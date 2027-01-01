package com.leagueos.modules.registration.api.dto;

import com.leagueos.modules.registration.domain.BanType;
import lombok.Data;

import java.time.LocalDate;
import java.util.UUID;

@Data
public class PlayerLeagueBanRequest {
    private UUID playerId;
    private UUID personId;
    private String fullName;
    private String teamNameSnapshot;
    private String curp;
    private String sourceMatchday;
    private BanType banType = BanType.TEMPORARY;
    private Integer durationYears;
    private LocalDate startsAt;
    private LocalDate endsAt;
    private String reason;
}
