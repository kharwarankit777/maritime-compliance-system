package com.maritime.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DrillDTO {
    private Long id;

    @NotBlank(message = "Drill title is required")
    private String title;

    @NotBlank(message = "Drill category is required")
    private String drillType;

    @NotNull(message = "Target ship ID is required")
    private Long shipId;

    private String shipName;

    @NotNull(message = "Scheduled date and time are required")
    private LocalDateTime scheduledDate;

    private boolean attended;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDrillType() { return drillType; }
    public void setDrillType(String drillType) { this.drillType = drillType; }
    public Long getShipId() { return shipId; }
    public void setShipId(Long shipId) { this.shipId = shipId; }
    public String getShipName() { return shipName; }
    public void setShipName(String shipName) { this.shipName = shipName; }
    public LocalDateTime getScheduledDate() { return scheduledDate; }
    public void setScheduledDate(LocalDateTime scheduledDate) { this.scheduledDate = scheduledDate; }
    public boolean isAttended() { return attended; }
    public void setAttended(boolean attended) { this.attended = attended; }
}