package com.maritime.repository;

import com.maritime.model.DrillAttendance;
import com.maritime.model.SafetyDrill;
import com.maritime.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface DrillAttendanceRepository extends JpaRepository<DrillAttendance, Long> {
    List<DrillAttendance> findByUser(User user);
    List<DrillAttendance> findByDrill(SafetyDrill drill);
    Optional<DrillAttendance> findByDrillAndUser(SafetyDrill drill, User user);
    void deleteByDrill(SafetyDrill drill);
    long countByAttendedTrue();
    List<DrillAttendance> findByAttendedFalseAndDrill_ScheduledDateBefore(LocalDateTime dateTime);
    List<DrillAttendance> findByDrill_Ship_Id(Long shipId);
}