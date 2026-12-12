package com.maritime.service;

import com.maritime.dto.AuthResponse;
import com.maritime.dto.LoginRequest;
import com.maritime.dto.RegisterRequest;
import com.maritime.enums.Role;
import com.maritime.model.DrillAttendance;
import com.maritime.model.SafetyDrill;
import com.maritime.model.Ship;
import com.maritime.model.User;
import com.maritime.repository.DrillAttendanceRepository;
import com.maritime.repository.SafetyDrillRepository;
import com.maritime.repository.ShipRepository;
import com.maritime.repository.UserRepository;
import com.maritime.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final ShipRepository shipRepository;
    private final SafetyDrillRepository safetyDrillRepository;
    private final DrillAttendanceRepository drillAttendanceRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            throw new IllegalArgumentException("Email already exists");
        }

        Role assignedRole = (request.getRole() != null) ? request.getRole() : Role.CREW;

        Ship ship = null;
        if (request.getShipId() != null) {
            ship = shipRepository.findById(request.getShipId())
                    .orElseThrow(() -> new RuntimeException("Ship not found"));
        }

        User user = User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(assignedRole)
                .ship(ship)
                .build();

        User savedUser = userRepository.save(user);

        // Sync newly onboarded CREW officer onto existing upcoming vessel drills
        if (assignedRole == Role.CREW && ship != null) {
            List<SafetyDrill> upcomingShipDrills =
                    safetyDrillRepository.findByShipAndScheduledDateAfter(ship, LocalDateTime.now());
            if (!upcomingShipDrills.isEmpty()) {
                List<DrillAttendance> rosterEntries = upcomingShipDrills.stream()
                        .map(drill -> DrillAttendance.builder()
                                .drill(drill)
                                .user(savedUser)
                                .attended(false)
                                .build())
                        .collect(Collectors.toList());
                drillAttendanceRepository.saveAll(rosterEntries);
            }
        }

        String token = jwtUtil.generateToken(savedUser);
        return new AuthResponse(token, savedUser.getRole().name(), savedUser.getName());
    }

    public AuthResponse login(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
        );

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));

        String token = jwtUtil.generateToken(user);
        return new AuthResponse(token, user.getRole().name(), user.getName());
    }
}