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

import java.time.LocalDate;
import java.time.LocalDateTime;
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

    public SafetyDrill createDrill(DrillDTO dto) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        User createdBy = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        Ship ship = shipRepository.findById(dto.getShipId())
                .orElseThrow(() -> new RuntimeException("Ship not found"));

        SafetyDrill drill = SafetyDrill.builder()
                .title(dto.getTitle())
                .drillType(dto.getDrillType())
                .ship(ship)
                .scheduledDate(dto.getScheduledDate())
                .createdBy(createdBy)
                .build();

        return safetyDrillRepository.save(drill);
    }

    public List<SafetyDrill> getAllDrills() {
        return safetyDrillRepository.findAll();
    }

    public List<DrillDTO> getUpcomingDrills(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        LocalDate today = LocalDate.now();
        List<SafetyDrill> drills = safetyDrillRepository.findByScheduledDateAfter(today.minusDays(1));

        return drills.stream()
                .filter(drill -> user.getShip() == null ||
                        (drill.getShip() != null && drill.getShip().getId().equals(user.getShip().getId())))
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
        Ship ship = shipRepository.findById(shipId)
                .orElseThrow(() -> new RuntimeException("Ship not found"));
        return safetyDrillRepository.findByShip(ship);
    }

    public DrillAttendance markAttendance(Long drillId, String email) {
        SafetyDrill drill = safetyDrillRepository.findById(drillId)
                .orElseThrow(() -> new RuntimeException("Drill not found"));

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // IDOR Security Guard: Verify crew belongs to the drill's target vessel
        if (user.getRole() == Role.CREW && user.getShip() != null && drill.getShip() != null
                && !drill.getShip().getId().equals(user.getShip().getId())) {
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
        return drillAttendanceRepository.findAll().stream()
                .filter(a -> a.getDrill() != null && a.getDrill().getId().equals(drillId))
                .map(a -> new DrillAttendanceDTO(
                        a.getId(),
                        a.getUser() != null ? a.getUser().getName() : "Unknown",
                        a.getUser() != null ? a.getUser().getEmail() : "",
                        a.isAttended(),
                        a.getSubmittedAt()
                ))
                .collect(Collectors.toList());
    }

    public void deleteDrill(Long id) {
        SafetyDrill drill = safetyDrillRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Drill not found"));

        List<DrillAttendance> linkedRecords = drillAttendanceRepository.findAll().stream()
                .filter(a -> a.getDrill() != null && a.getDrill().getId().equals(id))
                .collect(Collectors.toList());
        drillAttendanceRepository.deleteAll(linkedRecords);

        safetyDrillRepository.delete(drill);
    }
}