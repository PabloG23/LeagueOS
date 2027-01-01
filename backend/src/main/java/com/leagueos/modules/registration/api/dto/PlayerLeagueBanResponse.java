package com.leagueos.modules.registration.api.dto;

import com.leagueos.modules.registration.domain.BanStatus;
import com.leagueos.modules.registration.domain.BanType;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class PlayerLeagueBanResponse {
    private UUID id;
    private UUID playerId;
    private UUID personId;
    private String fullName;
    private String teamNameSnapshot;
    private String curp;
    private String sourceMatchday;
    private BanType banType;
    private Integer durationYears;
    private LocalDate startsAt;
    private LocalDate endsAt;
    private String reason;
    private BanStatus status;
    private boolean currentlyEnforced;
    private boolean expired;
    private LocalDateTime liftedAt;
    private String liftedReason;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
