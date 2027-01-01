package com.leagueos.modules.registration.persistence;

import com.leagueos.modules.registration.domain.BanStatus;
import com.leagueos.modules.registration.domain.PlayerLeagueBan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PlayerLeagueBanRepository extends JpaRepository<PlayerLeagueBan, UUID> {

    List<PlayerLeagueBan> findByTenantIdOrderByStartsAtDescCreatedAtDesc(UUID tenantId);

    Optional<PlayerLeagueBan> findByIdAndTenantId(UUID id, UUID tenantId);

    @Query("""
            SELECT b FROM PlayerLeagueBan b
            WHERE b.tenantId = :tenantId
              AND b.status = com.leagueos.modules.registration.domain.BanStatus.ACTIVE
              AND (b.banType IN (com.leagueos.modules.registration.domain.BanType.PERMANENT,
                                 com.leagueos.modules.registration.domain.BanType.INDEFINITE)
                   OR b.endsAt IS NULL
                   OR b.endsAt >= :today)
              AND b.player.id = :playerId
            """)
    List<PlayerLeagueBan> findActiveByTenantIdAndPlayerId(
            @Param("tenantId") UUID tenantId,
            @Param("playerId") UUID playerId,
            @Param("today") LocalDate today);

    @Query("""
            SELECT b FROM PlayerLeagueBan b
            WHERE b.tenantId = :tenantId
              AND b.status = com.leagueos.modules.registration.domain.BanStatus.ACTIVE
              AND (b.banType IN (com.leagueos.modules.registration.domain.BanType.PERMANENT,
                                 com.leagueos.modules.registration.domain.BanType.INDEFINITE)
                   OR b.endsAt IS NULL
                   OR b.endsAt >= :today)
              AND b.person.id = :personId
            """)
    List<PlayerLeagueBan> findActiveByTenantIdAndPersonId(
            @Param("tenantId") UUID tenantId,
            @Param("personId") UUID personId,
            @Param("today") LocalDate today);

    @Query("""
            SELECT b FROM PlayerLeagueBan b
            WHERE b.tenantId = :tenantId
              AND b.status = com.leagueos.modules.registration.domain.BanStatus.ACTIVE
              AND (b.banType IN (com.leagueos.modules.registration.domain.BanType.PERMANENT,
                                 com.leagueos.modules.registration.domain.BanType.INDEFINITE)
                   OR b.endsAt IS NULL
                   OR b.endsAt >= :today)
              AND UPPER(b.curp) = UPPER(:curp)
            """)
    List<PlayerLeagueBan> findActiveByTenantIdAndCurp(
            @Param("tenantId") UUID tenantId,
            @Param("curp") String curp,
            @Param("today") LocalDate today);

    @Query("""
            SELECT b FROM PlayerLeagueBan b
            WHERE b.tenantId = :tenantId
              AND b.status = com.leagueos.modules.registration.domain.BanStatus.ACTIVE
              AND (b.banType IN (com.leagueos.modules.registration.domain.BanType.PERMANENT,
                                 com.leagueos.modules.registration.domain.BanType.INDEFINITE)
                   OR b.endsAt IS NULL
                   OR b.endsAt >= :today)
              AND b.normalizedName = :normalizedName
            """)
    List<PlayerLeagueBan> findActiveByTenantIdAndNormalizedName(
            @Param("tenantId") UUID tenantId,
            @Param("normalizedName") String normalizedName,
            @Param("today") LocalDate today);

    long countByTenantIdAndStatus(UUID tenantId, BanStatus status);

    @Query("""
            SELECT b FROM PlayerLeagueBan b
            WHERE b.tenantId = :tenantId
              AND b.status = com.leagueos.modules.registration.domain.BanStatus.ACTIVE
              AND (b.banType IN (com.leagueos.modules.registration.domain.BanType.PERMANENT,
                                 com.leagueos.modules.registration.domain.BanType.INDEFINITE)
                   OR b.endsAt IS NULL
                   OR b.endsAt >= :today)
            """)
    List<PlayerLeagueBan> findAllActiveByTenantId(
            @Param("tenantId") UUID tenantId,
            @Param("today") LocalDate today);
}
