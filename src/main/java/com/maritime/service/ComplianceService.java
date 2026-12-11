package com.maritime.service;

import com.maritime.dto.ComplianceDTO;
import com.maritime.enums.TaskStatus;
import com.maritime.model.DrillAttendance;
import com.maritime.model.MaintenanceTask;
import com.maritime.model.SafetyDrill;
import com.maritime.model.Ship;
import com.maritime.repository.DrillAttendanceRepository;
import com.maritime.repository.MaintenanceTaskRepository;
import com.maritime.repository.SafetyDrillRepository;
import com.maritime.repository.ShipRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ComplianceService {

    private final MaintenanceTaskRepository maintenanceTaskRepository;
    private final DrillAttendanceRepository drillAttendanceRepository;
    private final SafetyDrillRepository safetyDrillRepository;
    private final ShipRepository shipRepository;

    public ComplianceDTO getComplianceDashboard() {
        long totalTasks = maintenanceTaskRepository.count();
        long completedTasks = maintenanceTaskRepository.countByStatus(TaskStatus.COMPLETED);
        LocalDate today = LocalDate.now();
        long overdueTasks = maintenanceTaskRepository.findByDueDateBeforeAndStatusNot(today, TaskStatus.COMPLETED).size();

        double maintenanceCompliancePercent = totalTasks > 0 ? ((double) completedTasks / totalTasks) * 100 : 0.0;

        long totalDrills = drillAttendanceRepository.count();
        long attendedDrills = drillAttendanceRepository.countByAttendedTrue();
        long missedDrills = drillAttendanceRepository.findByAttendedFalseAndDrill_ScheduledDateBefore(today).size();

        double drillCompliancePercent = totalDrills > 0 ? ((double) attendedDrills / totalDrills) * 100 : 0.0;
        double overallCompliancePercent = (maintenanceCompliancePercent + drillCompliancePercent) / 2;

        return ComplianceDTO.builder()
                .maintenanceCompliancePercent(maintenanceCompliancePercent)
                .drillCompliancePercent(drillCompliancePercent)
                .overallCompliancePercent(overallCompliancePercent)
                .totalTasks(totalTasks)
                .completedTasks(completedTasks)
                .overdueTasks(overdueTasks)
                .totalDrills(totalDrills)
                .attendedDrills(attendedDrills)
                .missedDrills(missedDrills)
                .build();
    }

    public ComplianceDTO getComplianceByShip(Long shipId) {
        Ship ship = shipRepository.findById(shipId)
                .orElseThrow(() -> new RuntimeException("Ship not found"));

        LocalDate today = LocalDate.now();
        List<MaintenanceTask> shipTasks = maintenanceTaskRepository.findByShip(ship);
        long totalTasks = shipTasks.size();
        long completedTasks = shipTasks.stream()
                .filter(t -> t.getStatus() == TaskStatus.COMPLETED)
                .count();
        long overdueTasks = shipTasks.stream()
                .filter(t -> t.getStatus() != TaskStatus.COMPLETED && t.getDueDate() != null && t.getDueDate().isBefore(today))
                .count();

        double maintenanceCompliancePercent = totalTasks > 0 ? ((double) completedTasks / totalTasks) * 100 : 0.0;

        List<DrillAttendance> shipAttendances = drillAttendanceRepository.findAll().stream()
                .filter(a -> a.getDrill() != null && a.getDrill().getShip() != null
                        && a.getDrill().getShip().getId().equals(shipId))
                .collect(Collectors.toList());

        long totalDrills = shipAttendances.size();
        long attendedDrills = shipAttendances.stream().filter(DrillAttendance::isAttended).count();
        long missedDrills = shipAttendances.stream()
                .filter(a -> !a.isAttended() && a.getDrill().getScheduledDate() != null
                        && a.getDrill().getScheduledDate().isBefore(today))
                .count();

        double drillCompliancePercent = totalDrills > 0 ? ((double) attendedDrills / totalDrills) * 100 : 0.0;
        double overallCompliancePercent = (maintenanceCompliancePercent + drillCompliancePercent) / 2;

        return ComplianceDTO.builder()
                .maintenanceCompliancePercent(maintenanceCompliancePercent)
                .drillCompliancePercent(drillCompliancePercent)
                .overallCompliancePercent(overallCompliancePercent)
                .totalTasks(totalTasks)
                .completedTasks(completedTasks)
                .overdueTasks(overdueTasks)
                .totalDrills(totalDrills)
                .attendedDrills(attendedDrills)
                .missedDrills(missedDrills)
                .build();
    }

    public String generateAuditCsvReport() {
        StringBuilder csv = new StringBuilder();
        csv.append("MARITIME COMPLIANCE & SAFETY AUDIT REPORT\n");
        csv.append("Generated Date,").append(LocalDate.now()).append("\n\n");

        csv.append("=== MAINTENANCE TASKS LOG ===\n");
        csv.append("Task ID,Title,Vessel,Assigned Crew,Status,Due Date,Inspection Notes\n");
        for (MaintenanceTask t : maintenanceTaskRepository.findAll()) {
            String shipName = t.getShip() != null ? t.getShip().getName() : "N/A";
            String crewName = t.getAssignedTo() != null ? t.getAssignedTo().getName() : "Unassigned";
            String notes = t.getNotes() != null ? t.getNotes().replace(",", ";") : "-";
            csv.append(t.getId()).append(",")
               .append("\"").append(t.getTitle()).append("\",")
               .append("\"").append(shipName).append("\",")
               .append("\"").append(crewName).append("\",")
               .append(t.getStatus()).append(",")
               .append(t.getDueDate()).append(",")
               .append("\"").append(notes).append("\"\n");
        }

        csv.append("\n=== SOLAS SAFETY DRILLS LOG ===\n");
        csv.append("Drill ID,Title,Category,Vessel,Scheduled Date\n");
        for (SafetyDrill d : safetyDrillRepository.findAll()) {
            String shipName = d.getShip() != null ? d.getShip().getName() : "N/A";
            csv.append(d.getId()).append(",")
               .append("\"").append(d.getTitle()).append("\",")
               .append(d.getDrillType()).append(",")
               .append("\"").append(shipName).append("\",")
               .append(d.getScheduledDate()).append("\n");
        }

        return csv.toString();
    }
}