package com.maritime.service;

import com.maritime.dto.MaintenanceTaskDTO;
import com.maritime.dto.TaskUpdateDTO;
import com.maritime.enums.Role;
import com.maritime.enums.TaskStatus;
import com.maritime.model.MaintenanceTask;
import com.maritime.model.Ship;
import com.maritime.model.User;
import com.maritime.repository.MaintenanceTaskRepository;
import com.maritime.repository.ShipRepository;
import com.maritime.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MaintenanceService {

    private final MaintenanceTaskRepository maintenanceTaskRepository;
    private final ShipRepository shipRepository;
    private final UserRepository userRepository;

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    public MaintenanceTask createTask(MaintenanceTaskDTO dto) {
        User createdBy = getCurrentUser();

        Ship ship = shipRepository.findById(dto.getShipId())
                .orElseThrow(() -> new RuntimeException("Ship not found"));

        User assignedTo = null;
        if (dto.getAssignedToUserId() != null) {
            assignedTo = userRepository.findById(dto.getAssignedToUserId())
                    .orElseThrow(() -> new RuntimeException("Assigned user not found"));

            if (assignedTo.getRole() == Role.CREW &&
                    (assignedTo.getShip() == null || !assignedTo.getShip().getId().equals(ship.getId()))) {
                throw new IllegalArgumentException("Assigned crew officer does not belong to the selected vessel.");
            }
        }

        MaintenanceTask task = MaintenanceTask.builder()
                .title(dto.getTitle())
                .description(dto.getDescription())
                .ship(ship)
                .assignedTo(assignedTo)
                .createdBy(createdBy)
                .dueDate(dto.getDueDate())
                .build();

        return maintenanceTaskRepository.save(task);
    }

    public List<MaintenanceTask> getAllTasks() {
        return maintenanceTaskRepository.findAll();
    }

    public List<MaintenanceTask> getTasksByUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return maintenanceTaskRepository.findByAssignedTo(user);
    }

    public List<MaintenanceTask> getTasksByShip(Long shipId) {
        User currentUser = getCurrentUser();

        if (currentUser.getRole() == Role.CREW &&
                (currentUser.getShip() == null || !currentUser.getShip().getId().equals(shipId))) {
            throw new AccessDeniedException("Access denied: You can only view maintenance tasks for your assigned vessel.");
        }

        Ship ship = shipRepository.findById(shipId)
                .orElseThrow(() -> new RuntimeException("Ship not found"));
        return maintenanceTaskRepository.findByShip(ship);
    }

    public MaintenanceTask updateTask(Long id, TaskUpdateDTO dto) {
        MaintenanceTask task = maintenanceTaskRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Task not found"));

        User currentUser = getCurrentUser();
        if (currentUser.getRole() == Role.CREW &&
                (task.getAssignedTo() == null || !task.getAssignedTo().getId().equals(currentUser.getId()))) {
            throw new AccessDeniedException("You can only update maintenance tasks assigned to you.");
        }

        task.setStatus(dto.getStatus());
        if (dto.getNotes() != null) {
            task.setNotes(dto.getNotes());
        }

        if (dto.getStatus() == TaskStatus.COMPLETED) {
            task.setCompletedAt(LocalDateTime.now());
        }

        return maintenanceTaskRepository.save(task);
    }

    public void deleteTask(Long id) {
        if (!maintenanceTaskRepository.existsById(id)) {
            throw new RuntimeException("Task not found");
        }
        maintenanceTaskRepository.deleteById(id);
    }

    public List<MaintenanceTask> getOverdueTasks() {
        return maintenanceTaskRepository.findByDueDateBeforeAndStatusNot(LocalDate.now(), TaskStatus.COMPLETED);
    }
}