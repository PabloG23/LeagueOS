package com.leagueos.modules.registration.persistence;

import com.leagueos.modules.registration.domain.PlayerTournamentSuspension;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PlayerTournamentSuspensionRepository extends JpaRepository<PlayerTournamentSuspension, UUID> {
    List<PlayerTournamentSuspension> findBySeasonId(UUID seasonId);
    List<PlayerTournamentSuspension> findByPlayerIdAndSeasonId(UUID playerId, UUID seasonId);
    void deleteBySourceMatchId(UUID sourceMatchId);
    void deleteByPlayerIdAndTenantId(UUID playerId, UUID tenantId);
    
    @Query("SELECT SUM(s.totalMatchesAssigned) FROM PlayerTournamentSuspension s WHERE s.player.id = :playerId AND s.season.id = :seasonId AND s.isTournamentBanned = false")
    Integer sumTotalMatchesAssignedByPlayerAndSeason(@Param("playerId") UUID playerId, @Param("seasonId") UUID seasonId);

    @Query("SELECT s FROM PlayerTournamentSuspension s WHERE s.player.id = :playerId AND s.season.id = :seasonId AND (s.remainingMatches > 0 OR s.isTournamentBanned = true)")
    List<PlayerTournamentSuspension> findActiveSuspensions(@Param("playerId") UUID playerId, @Param("seasonId") UUID seasonId);

    @Query("SELECT s FROM PlayerTournamentSuspension s WHERE s.season.id = :seasonId AND (s.remainingMatches > 0 OR s.isTournamentBanned = true)")
    List<PlayerTournamentSuspension> findActiveSuspensionsBySeason(@Param("seasonId") UUID seasonId);

    @Query("SELECT s FROM PlayerTournamentSuspension s WHERE s.tenantId = :tenantId AND (s.remainingMatches > 0 OR s.isTournamentBanned = true)")
    List<PlayerTournamentSuspension> findActiveSuspensionsByTenant(@Param("tenantId") UUID tenantId);

    @Query("SELECT COUNT(s) > 0 FROM PlayerTournamentSuspension s WHERE s.player.id = :playerId AND s.season.id = :seasonId AND s.isTournamentBanned = true")
    boolean existsTournamentBan(@Param("playerId") UUID playerId, @Param("seasonId") UUID seasonId);
}
