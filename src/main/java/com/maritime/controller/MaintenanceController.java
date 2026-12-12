package com.maritime.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.maritime.dto.MaintenanceTaskDTO;
import com.maritime.dto.TaskUpdateDTO;
import com.maritime.model.MaintenanceTask;
import com.maritime.service.MaintenanceService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/maintenance")
@RequiredArgsConstructor
public class MaintenanceController {

    private final MaintenanceService maintenanceService;

    @PostMapping("/tasks")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<MaintenanceTask> createTask(@Valid @RequestBody MaintenanceTaskDTO dto) {
        return ResponseEntity.ok(maintenanceService.createTask(dto));
    }

    @GetMapping("/tasks")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<List<MaintenanceTask>> getAllTasks() {
        return ResponseEntity.ok(maintenanceService.getAllTasks());
    }

    @GetMapping("/tasks/my")
    public ResponseEntity<List<MaintenanceTask>> getMyTasks(Authentication authentication) {
        return ResponseEntity.ok(maintenanceService.getTasksByUser(authentication.getName()));
    }

    @GetMapping("/tasks/ship/{shipId}")
    public ResponseEntity<List<MaintenanceTask>> getTasksByShip(@PathVariable Long shipId) {
        return ResponseEntity.ok(maintenanceService.getTasksByShip(shipId));
    }

    @PutMapping("/tasks/{id}")
    public ResponseEntity<MaintenanceTask> updateTask(@PathVariable Long id, @Valid @RequestBody TaskUpdateDTO dto) {
        return ResponseEntity.ok(maintenanceService.updateTask(id, dto));
    }

    @DeleteMapping("/tasks/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<String> deleteTask(@PathVariable Long id) {
        maintenanceService.deleteTask(id);
        return ResponseEntity.ok("Task deleted successfully");
    }

    @GetMapping("/tasks/overdue")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<List<MaintenanceTask>> getOverdueTasks() {
        return ResponseEntity.ok(maintenanceService.getOverdueTasks());
    }
}