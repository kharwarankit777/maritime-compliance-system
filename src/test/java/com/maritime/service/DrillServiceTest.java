package com.maritime.service;

import com.maritime.enums.Role;
import com.maritime.model.DrillAttendance;
import com.maritime.model.SafetyDrill;
import com.maritime.model.Ship;
import com.maritime.model.User;
import com.maritime.repository.DrillAttendanceRepository;
import com.maritime.repository.SafetyDrillRepository;
import com.maritime.repository.ShipRepository;
import com.maritime.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DrillServiceTest {

    @Mock
    private SafetyDrillRepository safetyDrillRepository;

    @Mock
    private DrillAttendanceRepository drillAttendanceRepository;

    @Mock
    private ShipRepository shipRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private DrillService drillService;

    @Test
    void markAttendance_ShouldThrowAccessDenied_WhenCrewBelongsToDifferentShip() {
        Ship shipA = Ship.builder().id(1L).name("Ocean Warrior").build();
        Ship shipB = Ship.builder().id(2L).name("MV Pacific Star").build();

        SafetyDrill drillOnShipA = SafetyDrill.builder()
                .id(100L)
                .title("Fire Drill")
                .ship(shipA)
                .scheduledDate(LocalDateTime.now().plusDays(1))
                .build();

        User crewOnShipB = User.builder()
                .id(5L)
                .email("crew.b@maritime.com")
                .role(Role.CREW)
                .ship(shipB)
                .build();

        when(safetyDrillRepository.findById(100L)).thenReturn(Optional.of(drillOnShipA));
        when(userRepository.findByEmail("crew.b@maritime.com")).thenReturn(Optional.of(crewOnShipB));

        assertThrows(AccessDeniedException.class,
                () -> drillService.markAttendance(100L, "crew.b@maritime.com"));
        verify(drillAttendanceRepository, never()).save(any());
    }

    @Test
    void markAttendance_ShouldMarkPresent_WhenCrewMatchesDrillVessel() {
        Ship shipA = Ship.builder().id(1L).name("Ocean Warrior").build();

        SafetyDrill drillOnShipA = SafetyDrill.builder()
                .id(100L)
                .title("Fire Drill")
                .ship(shipA)
                .scheduledDate(LocalDateTime.now().plusDays(1))
                .build();

        User crewOnShipA = User.builder()
                .id(5L)
                .email("crew.a@maritime.com")
                .role(Role.CREW)
                .ship(shipA)
                .build();

        DrillAttendance initialAbsentRow = DrillAttendance.builder()
                .id(50L)
                .drill(drillOnShipA)
                .user(crewOnShipA)
                .attended(false)
                .build();

        when(safetyDrillRepository.findById(100L)).thenReturn(Optional.of(drillOnShipA));
        when(userRepository.findByEmail("crew.a@maritime.com")).thenReturn(Optional.of(crewOnShipA));
        when(drillAttendanceRepository.findByDrillAndUser(drillOnShipA, crewOnShipA))
                .thenReturn(Optional.of(initialAbsentRow));
        when(drillAttendanceRepository.save(any(DrillAttendance.class))).thenAnswer(inv -> inv.getArgument(0));

        DrillAttendance result = drillService.markAttendance(100L, "crew.a@maritime.com");

        assertTrue(result.isAttended());
        assertNotNull(result.getSubmittedAt());
    }
}