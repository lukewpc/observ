import http from 'k6/http';
import { check, sleep, randomSeed } from 'k6';
import { Counter } from 'k6/metrics';
import { randomItem } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';

randomSeed(1234); // deterministic-ish

// Custom metrics
export const createdPasses = new Counter('created_passes');
export const createdBookings = new Counter('created_bookings');

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';

// Basic load profile:
// - 1m ramp up to 50 VUs
// - 3m at 50 VUs
// - 1m ramp down
export const options = {
  stages: [
    { duration: '1s', target: 50 },
    { duration: '10s', target: 50 },
    { duration: '1s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],      // 95% of requests < 500ms
    http_req_failed: ['rate<0.01'],        // < 1% errors
  },
};

// Shared in-memory store of IDs (per VU, not global across VUs)
let passIds = [];
let bookingIds = [];

// Helper: safer check wrapper to avoid "Value is not an object: null"
function safeCheck(res, name, fn) {
  if (!res) {
    // Optionally log or track this
    return false;
  }
  return check(res, { [name]: fn });
}

// Helper: random ISO string in the future
function inFuture(days) {
  const now = new Date();
  now.setDate(now.getDate() + days);
  return now.toISOString();
}

function createPass() {
  const payload = JSON.stringify({
    name: `Day Pass ${Math.random().toString(16).slice(2, 8)}`,
    validFrom: new Date().toISOString(),
    validTo: inFuture(1),
  });

  const res = http.post(`${BASE_URL}/passes`, payload, {
    headers: { 'Content-Type': 'application/json' },
  });

  safeCheck(res, 'create pass status is 201 or 200', (r) => r.status === 201 || r.status === 200);

  if (res && (res.status === 201 || res.status === 200)) {
    try {
      const body = res.json();
      if (body && body.id) {
        passIds.push(body.id);
        createdPasses.add(1);
      }
    } catch (_) {
      // ignore JSON errors in dummy test
    }
  }

  return res;
}

function listPasses() {
  const res = http.get(`${BASE_URL}/passes`);
  safeCheck(res, 'list passes status is 200', (r) => r.status === 200);
  return res;
}

function createBooking() {
  if (passIds.length === 0) {
    // ensure at least one pass exists for foreign key
    createPass();
  }

  if (passIds.length === 0) {
    // still nothing, bail out
    return null;
  }

  const passId = randomItem(passIds);
  const userId = '11111111-1111-1111-1111-111111111111'; // dummy constant user

  const payload = JSON.stringify({
    userId,
    passId,
    // bookedAt optional; API sets default if null
  });

  const res = http.post(`${BASE_URL}/bookings`, payload, {
    headers: { 'Content-Type': 'application/json' },
  });

  safeCheck(res, 'create booking status is 201 or 200', (r) => r.status === 201 || r.status === 200);

  if (res && (res.status === 201 || res.status === 200)) {
    try {
      const body = res.json();
      if (body && body.id) {
        bookingIds.push(body.id);
        createdBookings.add(1);
      }
    } catch (_) {
      // ignore JSON errors
    }
  }

  return res;
}

function listBookings() {
  const res = http.get(`${BASE_URL}/bookings`);
  safeCheck(res, 'list bookings status is 200', (r) => r.status === 200);
  return res;
}

function readRandomPass() {
  if (passIds.length === 0) return null;
  const id = randomItem(passIds);
  const res = http.get(`${BASE_URL}/passes/${id}`);
  safeCheck(res, 'get pass status is 200 or 404', (r) => r.status === 200 || r.status === 404);
  return res;
}

function readRandomBooking() {
  if (bookingIds.length === 0) return null;
  const id = randomItem(bookingIds);
  const res = http.get(`${BASE_URL}/bookings/${id}`);
  safeCheck(res, 'get booking status is 200 or 404', (r) => r.status === 200 || r.status === 404);
  return res;
}

// Optional: some deletes to exercise DELETE endpoints
function maybeDeleteRandomPass() {
  if (passIds.length === 0) return null;
  if (Math.random() > 0.1) return null; // 10% of iterations
  const id = passIds.pop();
  const res = http.del(`${BASE_URL}/passes/${id}`);
  safeCheck(res, 'delete pass status is 204 or 404', (r) => r.status === 204 || r.status === 404);
  return res;
}

function maybeDeleteRandomBooking() {
  if (bookingIds.length === 0) return null;
  if (Math.random() > 0.1) return null; // 10% of iterations
  const id = bookingIds.pop();
  const res = http.del(`${BASE_URL}/bookings/${id}`);
  safeCheck(res, 'delete booking status is 204 or 404', (r) => r.status === 204 || r.status === 404);
  return res;
}

export default function () {
  // Simple mix of operations per iteration
  // ~40% writes, ~60% reads

  // Pass-side
  if (Math.random() < 0.2) {
    createPass();
  } else {
    listPasses();
    readRandomPass();
  }

  // Booking-side
  if (Math.random() < 0.2) {
    createBooking();
  } else {
    listBookings();
    readRandomBooking();
  }

  // Some deletes
  maybeDeleteRandomPass();
  maybeDeleteRandomBooking();

  sleep(1);
}
