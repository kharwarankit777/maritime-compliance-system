package com.maritime.controller;

import com.maritime.dto.DrillAttendanceDTO;
import com.maritime.dto.DrillDTO;
import com.maritime.model.DrillAttendance;
import com.maritime.model.SafetyDrill;
import com.maritime.service.DrillService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/drills")
@RequiredArgsConstructor
public class DrillController {

    private final DrillService drillService;

    @PostMapping
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<SafetyDrill> createDrill(@Valid @RequestBody DrillDTO dto) {
        return ResponseEntity.ok(drillService.createDrill(dto));
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<List<SafetyDrill>> getAllDrills() {
        return ResponseEntity.ok(drillService.getAllDrills());
    }

    @GetMapping("/upcoming")
    public ResponseEntity<List<DrillDTO>> getUpcomingDrills(Authentication authentication) {
        return ResponseEntity.ok(drillService.getUpcomingDrills(authentication.getName()));
    }

    @GetMapping("/ship/{shipId}")
    public ResponseEntity<List<SafetyDrill>> getDrillsByShip(@PathVariable Long shipId) {
        return ResponseEntity.ok(drillService.getDrillsByShip(shipId));
    }

    @PostMapping("/{id}/attend")
    public ResponseEntity<DrillAttendance> markAttendance(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(drillService.markAttendance(id, authentication.getName()));
    }

    @GetMapping("/{id}/attendance")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<List<DrillAttendanceDTO>> getDrillAttendanceRoster(@PathVariable Long id) {
        return ResponseEntity.ok(drillService.getDrillAttendanceRoster(id));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<String> deleteDrill(@PathVariable Long id) {
        drillService.deleteDrill(id);
        return ResponseEntity.ok("Drill deleted successfully");
    }
}