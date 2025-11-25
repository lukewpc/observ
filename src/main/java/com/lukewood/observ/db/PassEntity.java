package com.lukewood.observ.db;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "pass")
public class PassEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;


}
