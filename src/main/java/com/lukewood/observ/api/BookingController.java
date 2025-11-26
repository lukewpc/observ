package com.lukewood.observ.api;

import com.lukewood.observ.db.BookingRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping
@RequiredArgsConstructor
public class BookingController {

    private final BookingRepo bookingRepo;
}
