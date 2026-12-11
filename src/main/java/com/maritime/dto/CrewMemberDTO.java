package com.maritime.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CrewMemberDTO {
    private Long id;
    private String name;
    private String email;
    private Long shipId;
    private String shipName;
}