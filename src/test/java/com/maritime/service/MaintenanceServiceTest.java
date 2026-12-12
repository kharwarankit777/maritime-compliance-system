package com.maritime.service;

import com.maritime.dto.TaskUpdateDTO;
import com.maritime.enums.Role;
import com.maritime.enums.TaskStatus;
import com.maritime.model.MaintenanceTask;
import com.maritime.model.User;
import com.maritime.repository.MaintenanceTaskRepository;
import com.maritime.repository.ShipRepository;
import com.maritime.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MaintenanceServiceTest {

    @Mock
    private MaintenanceTaskRepository maintenanceTaskRepository;

    @Mock
    private ShipRepository shipRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private MaintenanceService maintenanceService;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    private void mockAuthenticatedUser(String email) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(email, "password")
        );
    }

    @Test
    void updateTask_ShouldThrowAccessDenied_WhenCrewUpdatesAnotherUsersTask() {
        User assignedCrew = User.builder().id(1L).email("crew1@maritime.com").role(Role.CREW).build();
        User intruderCrew = User.builder().id(2L).email("crew2@maritime.com").role(Role.CREW).build();

        MaintenanceTask task = MaintenanceTask.builder()
                .id(10L)
                .title("Engine Oil Check")
                .status(TaskStatus.PENDING)
                .assignedTo(assignedCrew)
                .build();

        mockAuthenticatedUser("crew2@maritime.com");
        when(maintenanceTaskRepository.findById(10L)).thenReturn(Optional.of(task));
        when(userRepository.findByEmail("crew2@maritime.com")).thenReturn(Optional.of(intruderCrew));

        TaskUpdateDTO updateDTO = new TaskUpdateDTO(TaskStatus.COMPLETED, "Done");

        assertThrows(AccessDeniedException.class, () -> maintenanceService.updateTask(10L, updateDTO));
        verify(maintenanceTaskRepository, never()).save(any());
    }

    @Test
    void updateTask_ShouldSucceed_WhenAssignedCrewCompletesOwnTask() {
        User assignedCrew = User.builder().id(1L).email("crew1@maritime.com").role(Role.CREW).build();

        MaintenanceTask task = MaintenanceTask.builder()
                .id(10L)
                .title("Engine Oil Check")
                .status(TaskStatus.IN_PROGRESS)
                .assignedTo(assignedCrew)
                .build();

        mockAuthenticatedUser("crew1@maritime.com");
        when(maintenanceTaskRepository.findById(10L)).thenReturn(Optional.of(task));
        when(userRepository.findByEmail("crew1@maritime.com")).thenReturn(Optional.of(assignedCrew));
        when(maintenanceTaskRepository.save(any(MaintenanceTask.class))).thenAnswer(inv -> inv.getArgument(0));

        TaskUpdateDTO updateDTO = new TaskUpdateDTO(TaskStatus.COMPLETED, "Oil pressure verified");
        MaintenanceTask updated = maintenanceService.updateTask(10L, updateDTO);

        assertEquals(TaskStatus.COMPLETED, updated.getStatus());
        assertEquals("Oil pressure verified", updated.getNotes());
        assertNotNull(updated.getCompletedAt());
    }
}