package com.lukewood.observ.db;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "booking")
public class BookingEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;
}
