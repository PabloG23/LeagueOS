package com.leagueos.modules.registration.domain;

import com.leagueos.modules.league.domain.Person;
import com.leagueos.shared.infrastructure.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@Entity
@Table(name = "player_league_bans")
public class PlayerLeagueBan extends BaseEntity {

    @ManyToOne
    @JoinColumn(name = "player_id")
    private Player player;

    @ManyToOne
    @JoinColumn(name = "person_id")
    private Person person;

    @Column(name = "full_name", nullable = false, length = 200)
    private String fullName;

    @Column(name = "normalized_name", nullable = false, length = 200)
    private String normalizedName;

    @Column(name = "team_name_snapshot", length = 150)
    private String teamNameSnapshot;

    @Column(name = "curp", length = 18)
    private String curp;

    @Column(name = "source_matchday", length = 50)
    private String sourceMatchday;

    @Enumerated(EnumType.STRING)
    @Column(name = "ban_type", nullable = false, length = 20)
    private BanType banType = BanType.TEMPORARY;

    @Column(name = "duration_years")
    private Integer durationYears;

    @Column(name = "starts_at", nullable = false)
    private LocalDate startsAt;

    @Column(name = "ends_at")
    private LocalDate endsAt;

    @Column(name = "reason")
    private String reason;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private BanStatus status = BanStatus.ACTIVE;

    @Column(name = "lifted_at")
    private LocalDateTime liftedAt;

    @Column(name = "lifted_reason")
    private String liftedReason;

    @Column(name = "created_by")
    private UUID createdBy;

    @Column(name = "lifted_by")
    private UUID liftedBy;

    public boolean isCurrentlyEnforced(LocalDate today) {
        if (status != BanStatus.ACTIVE) {
            return false;
        }
        if (banType == BanType.PERMANENT || banType == BanType.INDEFINITE) {
            return true;
        }
        return endsAt == null || !endsAt.isBefore(today);
    }
}
