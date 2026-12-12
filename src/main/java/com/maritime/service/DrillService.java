package com.maritime.service;

import com.maritime.dto.DrillAttendanceDTO;
import com.maritime.dto.DrillDTO;
import com.maritime.enums.Role;
import com.maritime.model.DrillAttendance;
import com.maritime.model.SafetyDrill;
import com.maritime.model.Ship;
import com.maritime.model.User;
import com.maritime.repository.DrillAttendanceRepository;
import com.maritime.repository.SafetyDrillRepository;
import com.maritime.repository.ShipRepository;
import com.maritime.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DrillService {

    private final SafetyDrillRepository safetyDrillRepository;
    private final DrillAttendanceRepository drillAttendanceRepository;
    private final ShipRepository shipRepository;
    private final UserRepository userRepository;

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    @Transactional
    public SafetyDrill createDrill(DrillDTO dto) {
        User createdBy = getCurrentUser();

        Ship ship = shipRepository.findById(dto.getShipId())
                .orElseThrow(() -> new RuntimeException("Ship not found"));

        SafetyDrill drill = SafetyDrill.builder()
                .title(dto.getTitle())
                .drillType(dto.getDrillType())
                .ship(ship)
                .scheduledDate(dto.getScheduledDate())
                .createdBy(createdBy)
                .build();

        SafetyDrill savedDrill = safetyDrillRepository.save(drill);

        // Pre-populate default attended=false rows for all crew assigned to this vessel
        List<User> vesselCrew = userRepository.findByRoleAndShip(Role.CREW, ship);
        if (!vesselCrew.isEmpty()) {
            List<DrillAttendance> initialRoster = vesselCrew.stream()
                    .map(crew -> DrillAttendance.builder()
                            .drill(savedDrill)
                            .user(crew)
                            .attended(false)
                            .build())
                    .collect(Collectors.toList());
            drillAttendanceRepository.saveAll(initialRoster);
        }

        return savedDrill;
    }

    public List<SafetyDrill> getAllDrills() {
        return safetyDrillRepository.findAll();
    }

    public List<DrillDTO> getUpcomingDrills(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (user.getRole() == Role.CREW && user.getShip() == null) {
            return Collections.emptyList();
        }

        LocalDateTime cutoff = LocalDateTime.now().minusDays(1);
        List<SafetyDrill> drills = (user.getRole() == Role.CREW)
                ? safetyDrillRepository.findByShipAndScheduledDateAfter(user.getShip(), cutoff)
                : safetyDrillRepository.findByScheduledDateAfter(cutoff);

        return drills.stream()
                .map(drill -> {
                    boolean isAttended = drillAttendanceRepository.findByDrillAndUser(drill, user)
                            .map(DrillAttendance::isAttended)
                            .orElse(false);

                    DrillDTO dto = new DrillDTO();
                    dto.setId(drill.getId());
                    dto.setTitle(drill.getTitle());
                    dto.setDrillType(drill.getDrillType());
                    dto.setShipId(drill.getShip() != null ? drill.getShip().getId() : null);
                    dto.setShipName(drill.getShip() != null ? drill.getShip().getName() : null);
                    dto.setScheduledDate(drill.getScheduledDate());
                    dto.setAttended(isAttended);
                    return dto;
                })
                .collect(Collectors.toList());
    }

    public List<SafetyDrill> getDrillsByShip(Long shipId) {
        User currentUser = getCurrentUser();
        if (currentUser.getRole() == Role.CREW &&
                (currentUser.getShip() == null || !currentUser.getShip().getId().equals(shipId))) {
            throw new AccessDeniedException("Access denied: You can only view drills for your assigned vessel.");
        }

        Ship ship = shipRepository.findById(shipId)
                .orElseThrow(() -> new RuntimeException("Ship not found"));
        return safetyDrillRepository.findByShip(ship);
    }

    @Transactional
    public DrillAttendance markAttendance(Long drillId, String email) {
        SafetyDrill drill = safetyDrillRepository.findById(drillId)
                .orElseThrow(() -> new RuntimeException("Drill not found"));

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // IDOR Security Guard: Reject unassigned crew or cross-vessel crew
        if (user.getRole() == Role.CREW &&
                (user.getShip() == null || drill.getShip() == null ||
                 !drill.getShip().getId().equals(user.getShip().getId()))) {
            throw new AccessDeniedException("You are not assigned to the vessel for this safety drill.");
        }

        // Duplicate Attendance Guard: Preserve original check-in timestamp if already attended
        Optional<DrillAttendance> existing = drillAttendanceRepository.findByDrillAndUser(drill, user);
        if (existing.isPresent() && existing.get().isAttended()) {
            return existing.get();
        }

        DrillAttendance attendance = existing.orElse(DrillAttendance.builder()
                .drill(drill)
                .user(user)
                .build());

        attendance.setAttended(true);
        attendance.setSubmittedAt(LocalDateTime.now());

        return drillAttendanceRepository.save(attendance);
    }

    public List<DrillAttendanceDTO> getDrillAttendanceRoster(Long drillId) {
        SafetyDrill drill = safetyDrillRepository.findById(drillId)
                .orElseThrow(() -> new RuntimeException("Drill not found"));

        return drillAttendanceRepository.findByDrill(drill).stream()
                .map(a -> new DrillAttendanceDTO(
                        a.getId(),
                        a.getUser() != null ? a.getUser().getName() : "Unknown",
                        a.getUser() != null ? a.getUser().getEmail() : "",
                        a.isAttended(),
                        a.getSubmittedAt()
                ))
                .collect(Collectors.toList());
    }

    @Transactional
    public void deleteDrill(Long id) {
        SafetyDrill drill = safetyDrillRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Drill not found"));

        drillAttendanceRepository.deleteByDrill(drill);
        safetyDrillRepository.delete(drill);
    }
}