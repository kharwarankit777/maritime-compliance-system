package com.maritime.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DrillAttendanceDTO {
    private Long id;
    private String crewName;
    private String crewEmail;
    private boolean attended;
    private LocalDateTime submittedAt;
}