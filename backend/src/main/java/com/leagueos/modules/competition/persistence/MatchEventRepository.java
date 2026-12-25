package com.leagueos.modules.competition.persistence;

import com.leagueos.modules.competition.domain.MatchEvent;
import com.leagueos.modules.competition.api.dto.PlayerStatDTO;
import com.leagueos.modules.competition.api.dto.TeamStatDTO;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface MatchEventRepository extends JpaRepository<MatchEvent, UUID> {
    List<MatchEvent> findByMatchId(UUID matchId);
    void deleteByMatchId(UUID matchId);

    @Query("SELECT COUNT(e) FROM MatchEvent e WHERE e.player.id = :playerId AND e.eventType = :eventType")
    int countEventsByPlayerIdAndEventType(@Param("playerId") UUID playerId, @Param("eventType") com.leagueos.modules.competition.domain.MatchEvent.MatchEventType eventType);

    @Query("SELECT COUNT(DISTINCT e.match.id) FROM MatchEvent e WHERE e.player.id = :playerId AND e.eventType = :eventType")
    int countMatchesByPlayerIdAndEventType(@Param("playerId") UUID playerId, @Param("eventType") com.leagueos.modules.competition.domain.MatchEvent.MatchEventType eventType);

    @Query("SELECT COUNT(DISTINCT e.match.id) FROM MatchEvent e WHERE e.player.id = :playerId")
    int countDistinctMatchesByPlayerId(@Param("playerId") UUID playerId);

    @Query("SELECT e.player.id, COUNT(DISTINCT e.match.id) FROM MatchEvent e JOIN e.match m " +
           "WHERE m.season.id = :seasonId AND e.team.id = :teamId AND m.stage = 'REGULAR' " +
           "AND e.eventType = 'APPEARANCE' GROUP BY e.player.id")
    List<Object[]> countRegularSeasonAppearancesByTeam(@Param("seasonId") UUID seasonId, @Param("teamId") UUID teamId);

    @Query("SELECT e FROM MatchEvent e " +
           "JOIN FETCH e.match m " +
           "JOIN FETCH m.homeTeam ht " +
           "JOIN FETCH m.awayTeam at " +
           "JOIN FETCH e.team t " +
           "WHERE e.player.id = :playerId " +
           "ORDER BY m.matchday ASC, m.matchDate ASC")
    List<MatchEvent> findEventsWithMatchDetailsByPlayerId(@Param("playerId") UUID playerId);

    @Query("SELECT new com.leagueos.modules.competition.api.dto.TeamStatDTO(t.id, t.name, COUNT(e), 0) " +
           "FROM MatchEvent e JOIN e.match m JOIN e.team t " +
           "WHERE e.eventType = 'RED_CARD' AND m.season.id IN :seasonIds " +
           "GROUP BY t.id, t.name " +
           "ORDER BY COUNT(e) DESC")
    List<TeamStatDTO> countRedCardsByTeamForSeason(@Param("seasonIds") List<UUID> seasonIds);

    @Query("SELECT new com.leagueos.modules.competition.api.dto.PlayerStatDTO(p.id, CONCAT(per.firstName, ' ', per.lastName), t.name, t.id, COUNT(e), 0) " +
           "FROM MatchEvent e JOIN e.match m JOIN e.player p JOIN p.person per JOIN e.team t " +
           "WHERE e.eventType = 'RED_CARD' AND m.season.id IN :seasonIds " +
           "GROUP BY p.id, per.firstName, per.lastName, t.name, t.id " +
           "ORDER BY COUNT(e) DESC")
    List<PlayerStatDTO> countRedCardsByPlayerForSeason(@Param("seasonIds") List<UUID> seasonIds);

    @Query("SELECT new com.leagueos.modules.competition.api.dto.PlayerStatDTO(p.id, CONCAT(per.firstName, ' ', per.lastName), t.name, t.id, COUNT(e), 0, MAX(e.notes)) " +
           "FROM MatchEvent e JOIN e.match m JOIN e.player p JOIN p.person per JOIN e.team t " +
           "WHERE e.eventType = 'RED_CARD' AND m.season.id IN :seasonIds AND m.matchday = :matchday " +
           "GROUP BY p.id, per.firstName, per.lastName, t.name, t.id " +
           "ORDER BY COUNT(e) DESC")
    List<PlayerStatDTO> countRedCardsByPlayerForMatchday(@Param("seasonIds") List<UUID> seasonIds, @Param("matchday") Integer matchday);

    @Query("SELECT new com.leagueos.modules.competition.api.dto.PlayerScorerDTO(p.id, CONCAT(per.firstName, ' ', per.lastName), t.name, t.id, COUNT(e), per.profilePhotoUrl) " +
           "FROM MatchEvent e JOIN e.match m JOIN e.player p JOIN p.person per JOIN e.team t " +
           "WHERE e.eventType = 'GOAL' AND m.season.id IN :seasonIds " +
           "GROUP BY p.id, per.firstName, per.lastName, t.name, t.id, per.profilePhotoUrl " +
           "ORDER BY COUNT(e) DESC")
    List<com.leagueos.modules.competition.api.dto.PlayerScorerDTO> countGoalsByPlayerForSeason(@Param("seasonIds") List<UUID> seasonIds);

    @Query("SELECT e.player.id, e.eventType, COUNT(e) FROM MatchEvent e WHERE e.player.tenantId = :tenantId GROUP BY e.player.id, e.eventType")
    List<Object[]> countEventsGroupedByPlayerAndType(@Param("tenantId") UUID tenantId);

    @Query("SELECT e.player.id, COUNT(DISTINCT e.match.id) FROM MatchEvent e WHERE e.player.tenantId = :tenantId GROUP BY e.player.id")
    List<Object[]> countMatchesGroupedByPlayer(@Param("tenantId") UUID tenantId);

    @Query("SELECT COUNT(e) FROM MatchEvent e JOIN e.match m " +
           "WHERE e.player.id = :playerId AND e.eventType = 'YELLOW_CARD' " +
           "AND NOT EXISTS (SELECT 1 FROM MatchEvent rc WHERE rc.match.id = m.id AND rc.player.id = :playerId AND rc.eventType = 'RED_CARD')")
    int countEffectiveYellowCardsByPlayerId(@Param("playerId") UUID playerId);

    @Query("SELECT e.player.id, COUNT(e) FROM MatchEvent e JOIN e.match m " +
           "WHERE e.player.tenantId = :tenantId AND e.eventType = 'YELLOW_CARD' " +
           "AND NOT EXISTS (SELECT 1 FROM MatchEvent rc WHERE rc.match.id = m.id AND rc.player.id = e.player.id AND rc.eventType = 'RED_CARD') " +
           "GROUP BY e.player.id")
    List<Object[]> countEffectiveYellowCardsGroupedByPlayer(@Param("tenantId") UUID tenantId);

    @Query("SELECT t.id, COUNT(e) FROM MatchEvent e JOIN e.match m JOIN e.team t " +
           "WHERE m.season.id = :seasonId AND (" +
           "  e.eventType = 'RED_CARD' " +
           "  OR (e.eventType = 'YELLOW_CARD' AND NOT EXISTS (" +
           "    SELECT 1 FROM MatchEvent rc WHERE rc.match.id = m.id AND rc.player.id = e.player.id AND rc.eventType = 'RED_CARD'" +
           "  ))" +
           ") " +
           "GROUP BY t.id")
    List<Object[]> countTotalCardsByTeamForSeason(@Param("seasonId") UUID seasonId);

    @Query("SELECT new com.leagueos.modules.competition.api.dto.PlayerStatDTO(p.id, CONCAT(per.firstName, ' ', per.lastName), t.name, t.id, COUNT(e), 0) " +
           "FROM MatchEvent e JOIN e.match m JOIN e.player p JOIN p.person per JOIN e.team t " +
           "WHERE e.eventType = 'YELLOW_CARD' AND m.season.id IN :seasonIds " +
           "AND NOT EXISTS (SELECT 1 FROM MatchEvent rc WHERE rc.match.id = m.id AND rc.player.id = p.id AND rc.eventType = 'RED_CARD') " +
           "GROUP BY p.id, per.firstName, per.lastName, t.name, t.id " +
           "ORDER BY COUNT(e) DESC")
    List<PlayerStatDTO> countYellowCardsByPlayerForSeason(@Param("seasonIds") List<UUID> seasonIds);

    @Query("SELECT COUNT(e) FROM MatchEvent e JOIN e.match m " +
           "WHERE e.player.id = :playerId AND e.eventType = 'YELLOW_CARD' AND m.season.id = :seasonId " +
           "AND NOT EXISTS (SELECT 1 FROM MatchEvent rc WHERE rc.match.id = m.id AND rc.player.id = :playerId AND rc.eventType = 'RED_CARD')")
    int countYellowCardsByPlayerAndSeason(@Param("playerId") UUID playerId, @Param("seasonId") UUID seasonId);
}
