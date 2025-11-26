package com.lukewood.observ.api;

import com.lukewood.observ.db.BookingEntity;
import com.lukewood.observ.db.BookingRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingRepo bookingRepo;

    @GetMapping
    public List<BookingEntity> getAll() {
        return bookingRepo.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<BookingEntity> getById(@PathVariable UUID id) {
        return bookingRepo.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<BookingEntity> create(@RequestBody BookingEntity booking) {
        booking.setId(null);
        if (booking.getBookedAt() == null) {
            booking.setBookedAt(Instant.now());
        }
        BookingEntity saved = bookingRepo.save(booking);
        return ResponseEntity
                .created(URI.create("/bookings/" + saved.getId()))
                .body(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<BookingEntity> update(@PathVariable UUID id,
                                                @RequestBody BookingEntity booking) {
        return bookingRepo.findById(id)
                .map(existing -> {
                    existing.setUserId(booking.getUserId());
                    existing.setPassId(booking.getPassId());
                    existing.setBookedAt(booking.getBookedAt());
                    BookingEntity saved = bookingRepo.save(existing);
                    return ResponseEntity.ok(saved);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        if (!bookingRepo.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        bookingRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
