package com.lukewood.observ.api;

import com.lukewood.observ.db.PassEntity;
import com.lukewood.observ.db.PassRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/passes")
@RequiredArgsConstructor
public class PassController {

    private final PassRepo passRepo;

    @GetMapping
    public List<PassEntity> getAll() {
        return passRepo.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<PassEntity> getById(@PathVariable UUID id) {
        return passRepo.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<PassEntity> create(@RequestBody PassEntity pass) {
        // defensive: ensure client cannot set ID
        pass.setId(null);
        PassEntity saved = passRepo.save(pass);
        return ResponseEntity
                .created(URI.create("/passes/" + saved.getId()))
                .body(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<PassEntity> update(@PathVariable UUID id,
                                             @RequestBody PassEntity pass) {
        return passRepo.findById(id)
                .map(existing -> {
                    // naive update; copy fields you actually want mutable
                    existing.setName(pass.getName());
                    existing.setValidFrom(pass.getValidFrom());
                    existing.setValidTo(pass.getValidTo());
                    PassEntity saved = passRepo.save(existing);
                    return ResponseEntity.ok(saved);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        if (!passRepo.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        passRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
