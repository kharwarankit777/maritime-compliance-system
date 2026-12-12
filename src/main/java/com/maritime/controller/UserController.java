package com.maritime.controller;

import com.maritime.dto.CrewMemberDTO;
import com.maritime.enums.Role;
import com.maritime.model.User;
import com.maritime.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserRepository userRepository;

    @GetMapping("/me")
    public ResponseEntity<CrewMemberDTO> getCurrentUserProfile(Authentication authentication) {
        User user = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        CrewMemberDTO profile = new CrewMemberDTO(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getShip() != null ? user.getShip().getId() : null,
                user.getShip() != null ? user.getShip().getName() : "Fleet Command"
        );
        return ResponseEntity.ok(profile);
    }

    @GetMapping("/crew")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<List<CrewMemberDTO>> getAllCrewMembers() {
        List<CrewMemberDTO> crewList = userRepository.findByRole(Role.CREW).stream()
                .map(user -> new CrewMemberDTO(
                        user.getId(),
                        user.getName(),
                        user.getEmail(),
                        user.getShip() != null ? user.getShip().getId() : null,
                        user.getShip() != null ? user.getShip().getName() : "Unassigned"
                ))
                .collect(Collectors.toList());

        return ResponseEntity.ok(crewList);
    }
}