package com.leagueos.modules.competition.service;

import com.leagueos.modules.competition.api.dto.UpdateMatchScheduleRequest;
import com.leagueos.modules.competition.domain.Match;
import com.leagueos.modules.competition.domain.MatchEvent;
import com.leagueos.modules.competition.domain.MatchStage;
import com.leagueos.modules.competition.persistence.MatchEventRepository;
import com.leagueos.modules.competition.persistence.MatchRepository;
import com.leagueos.modules.league.domain.Team;
import com.leagueos.modules.league.persistence.TeamRepository;
import com.leagueos.modules.registration.domain.Player;
import com.leagueos.modules.registration.persistence.PlayerRepository;
import com.leagueos.modules.tenant.domain.TenantSettings;
import com.leagueos.modules.tenant.service.TenantSettingsService;
import com.leagueos.shared.context.TenantContext;
import com.leagueos.shared.domain.exception.ResourceNotFoundException;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MatchService {

    private final MatchRepository matchRepository;
    private final MatchEventRepository matchEventRepository;
    private final PlayerRepository playerRepository;
    private final TeamRepository teamRepository;
    private final TenantSettingsService tenantSettingsService;
    private final PlayoffService playoffService;
    private final com.leagueos.modules.registration.persistence.PlayerTournamentSuspensionRepository playerTournamentSuspensionRepository;
    private final com.leagueos.modules.registration.persistence.SeasonRosterRepository seasonRosterRepository;

    @Transactional
    public void submitMatchReport(UUID matchId, List<MatchEvent> events) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));

        TenantSettings settings = tenantSettingsService.getCurrentSettings();
        boolean trackTournamentDiscipline = settings != null
                && settings.isEnableAccumulatedYellowSuspensions()
                && playerTournamentSuspensionRepository != null;

        Set<UUID> affectedPlayerIds = new HashSet<>();
        if (trackTournamentDiscipline) {
            List<MatchEvent> previousEvents = matchEventRepository.findByMatchId(matchId);
            if (previousEvents != null) {
                for (MatchEvent prev : previousEvents) {
                    if (prev.getPlayer() != null && prev.getPlayer().getId() != null) {
                        affectedPlayerIds.add(prev.getPlayer().getId());
                    }
                }
            }
        }

        matchEventRepository.deleteByMatchId(matchId);
        matchEventRepository.flush();

        int homeGoals = 0;
        int awayGoals = 0;
        boolean isDoubleForfeit = false;

        List<MatchEvent> eventsToSave = new ArrayList<>();

        if (events != null) {
            for (MatchEvent eventRaw : events) {
                if (eventRaw.getEventType() == MatchEvent.MatchEventType.DOUBLE_FORFEIT) {
                    isDoubleForfeit = true;
                    continue;
                }

                MatchEvent event = buildMatchEvent(eventRaw, match);
                eventsToSave.add(event);

                if (event.getPlayer() != null && event.getPlayer().getId() != null) {
                    affectedPlayerIds.add(event.getPlayer().getId());
                }

                if (event.getEventType() == MatchEvent.MatchEventType.GOAL && event.getTeam() != null) {
                    if (match.getHomeTeam() != null && match.getHomeTeam().getId().equals(event.getTeam().getId())) {
                        homeGoals++;
                    } else if (match.getAwayTeam() != null && match.getAwayTeam().getId().equals(event.getTeam().getId())) {
                        awayGoals++;
                    }
                }

                if (!trackTournamentDiscipline && event.getEventType() == MatchEvent.MatchEventType.RED_CARD) {
                    applyLegacyRedCardSuspension(event, match);
                }
            }
        }

        if (!eventsToSave.isEmpty()) {
            matchEventRepository.saveAll(eventsToSave);
            matchEventRepository.flush();
        }

        match.setHomeScore(homeGoals);
        match.setAwayScore(awayGoals);
        match.setStatus(Match.MatchStatus.FINISHED);
        match.setIsDoubleForfeit(isDoubleForfeit);
        matchRepository.save(match);

        if (trackTournamentDiscipline) {
            matchRepository.flush();
            recalculateDisciplineForMatchTeams(match, settings, affectedPlayerIds);
        }

        if (MatchStage.PLAYOFFS.equals(match.getStage()) && match.getPlayoffTie() != null) {
            playoffService.resolveTie(match.getPlayoffTie().getId());
        }
    }

    @Transactional
    public Match updateMatchScore(UUID matchId, com.leagueos.modules.competition.api.dto.UpdateMatchScoreRequest request) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));

        if (!match.getTenantId().equals(TenantContext.getCurrentTenant())) {
            throw new IllegalStateException("Match does not belong to the current tenant");
        }

        if (request.getHomeScore() != null) {
            match.setHomeScore(request.getHomeScore());
        }
        if (request.getAwayScore() != null) {
            match.setAwayScore(request.getAwayScore());
        }
        if (request.getStatus() != null) {
            match.setStatus(request.getStatus());
        } else {
            match.setStatus(Match.MatchStatus.FINISHED);
        }
        if (request.getIsDoubleForfeit() != null) {
            match.setIsDoubleForfeit(request.getIsDoubleForfeit());
        }

        if (match.getHomeScore() != null && match.getAwayScore() != null && !match.getHomeScore().equals(match.getAwayScore())) {
            match.setHomePenaltyScore(null);
            match.setAwayPenaltyScore(null);
            match.setPenaltyWinnerTeam(null);
        } else {
            if (request.getHomePenaltyScore() != null) {
                match.setHomePenaltyScore(request.getHomePenaltyScore());
            }
            if (request.getAwayPenaltyScore() != null) {
                match.setAwayPenaltyScore(request.getAwayPenaltyScore());
            }

            if (request.getPenaltyWinnerTeamId() != null) {
                Team penaltyWinner = teamRepository.findById(request.getPenaltyWinnerTeamId()).orElse(null);
                match.setPenaltyWinnerTeam(penaltyWinner);
            } else if (Boolean.TRUE.equals(request.getClearPenaltyWinner())) {
                match.setPenaltyWinnerTeam(null);
                match.setHomePenaltyScore(null);
                match.setAwayPenaltyScore(null);
            } else if (match.getHomePenaltyScore() != null && match.getAwayPenaltyScore() != null) {
                if (match.getHomePenaltyScore() > match.getAwayPenaltyScore()) {
                    match.setPenaltyWinnerTeam(match.getHomeTeam());
                } else if (match.getAwayPenaltyScore() > match.getHomePenaltyScore()) {
                    match.setPenaltyWinnerTeam(match.getAwayTeam());
                }
            }
        }

        Match savedMatch = matchRepository.save(match);

        TenantSettings settings = tenantSettingsService.getCurrentSettings();
        if (settings != null
                && settings.isEnableAccumulatedYellowSuspensions()
                && playerTournamentSuspensionRepository != null
                && savedMatch.getStatus() == Match.MatchStatus.FINISHED) {
            matchRepository.flush();
            recalculateDisciplineForMatchTeams(savedMatch, settings, Set.of());
        }

        if (MatchStage.PLAYOFFS.equals(savedMatch.getStage()) && savedMatch.getPlayoffTie() != null) {
            playoffService.resolveTie(savedMatch.getPlayoffTie().getId());
        }

        return savedMatch;
    }

    public List<Match> getMatchesByMatchday(Integer matchday) {
        return matchRepository.findByMatchday(matchday);
    }

    public List<MatchEvent> getMatchEvents(UUID matchId) {
        return matchEventRepository.findByMatchId(matchId);
    }

    private final com.leagueos.modules.league.persistence.SoccerFieldRepository soccerFieldRepository;
    private final com.leagueos.modules.referee.persistence.RefereeRepository refereeRepository;

    @Transactional
    public Match updateMatchSchedule(UUID matchId, UpdateMatchScheduleRequest request) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found: " + matchId));

        if (!match.getTenantId().equals(TenantContext.getCurrentTenant())) {
            throw new IllegalStateException("Match does not belong to the current tenant");
        }

        match.setMatchDate(request.getMatchDate());

        if (request.getFieldId() != null) {
            com.leagueos.modules.league.domain.SoccerField field = soccerFieldRepository
                    .findByIdAndTenantId(request.getFieldId(), match.getTenantId())
                    .orElse(null);
            match.setField(field);
            if (field != null) {
                match.setLocation(field.getName());
            } else {
                match.setLocation(request.getLocation());
            }
        } else {
            match.setField(null);
            match.setLocation(request.getLocation());
        }

        if (request.getRefereeId() != null) {
            com.leagueos.modules.referee.domain.Referee referee = refereeRepository
                    .findByIdAndTenantId(request.getRefereeId(), match.getTenantId())
                    .orElse(null);
            match.setReferee(referee);
        } else {
            match.setReferee(null);
        }

        return matchRepository.save(match);
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    /** Factory method that creates a persisted MatchEvent from a raw incoming event. */
    private MatchEvent buildMatchEvent(MatchEvent raw, Match match) {
        MatchEvent event = new MatchEvent();
        event.setMatch(match);
        event.setTenantId(match.getTenantId());

        if (raw.getPlayer() != null && raw.getPlayer().getId() != null) {
            Player player = playerRepository.findById(raw.getPlayer().getId()).orElse(null);
            event.setPlayer(player);
        } else {
            event.setPlayer(null);
        }

        if (raw.getTeam() != null && raw.getTeam().getId() != null) {
            Team team = teamRepository.findById(raw.getTeam().getId()).orElse(null);
            event.setTeam(team != null ? team : match.getHomeTeam());
        } else {
            event.setTeam(match.getHomeTeam());
        }

        event.setEventType(raw.getEventType());
        event.setSuspensionMatchdays(raw.getSuspensionMatchdays());
        event.setNotes(raw.getNotes());
        return event;
    }

    private void applyLegacyRedCardSuspension(MatchEvent event, Match match) {
        if (event.getPlayer() == null) return;
        Player player = playerRepository.findById(event.getPlayer().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Player not found: " + event.getPlayer().getId()));
        int suspensionDuration = event.getSuspensionMatchdays() != null ? event.getSuspensionMatchdays() : 1;
        int currentMatchday = match.getMatchday() != null ? match.getMatchday() : 0;
        int targetUntil = currentMatchday + suspensionDuration;
        int existingUntil = player.getSuspendedUntilMatchday() != null ? player.getSuspendedUntilMatchday() : 0;
        player.setSuspendedUntilMatchday(Math.max(existingUntil, targetUntil));
        playerRepository.save(player);
    }

    /**
     * Event-sourced recalculation of suspensions across all tournaments (Liga + Copa) for every player
     * involved in a match or belonging to the two competing teams.
     * Guarantees exact remaining matches when:
     * - a team has byes or postponed/deferred matches (served only by FINISHED team matches),
     * - a match ends in default / forfeit (counts as served),
     * - any past match report is edited or cards are removed (full deterministic replay),
     * - any yellow card occurs in the same match as a red card (absorbed, does not count).
     */
    private void recalculateDisciplineForMatchTeams(Match match, TenantSettings settings, Set<UUID> initialPlayerIds) {
        UUID tenantId = match.getTenantId();
        Set<UUID> playerIds = new HashSet<>(initialPlayerIds);

        if (seasonRosterRepository != null && match.getSeason() != null) {
            if (match.getHomeTeam() != null) {
                seasonRosterRepository.findByTeamIdAndSeasonId(match.getHomeTeam().getId(), match.getSeason().getId())
                        .forEach(r -> {
                            if (r.getPlayer() != null && r.getPlayer().getId() != null) {
                                playerIds.add(r.getPlayer().getId());
                            }
                        });
            }
            if (match.getAwayTeam() != null) {
                seasonRosterRepository.findByTeamIdAndSeasonId(match.getAwayTeam().getId(), match.getSeason().getId())
                        .forEach(r -> {
                            if (r.getPlayer() != null && r.getPlayer().getId() != null) {
                                playerIds.add(r.getPlayer().getId());
                            }
                        });
            }
        }

        for (UUID playerId : playerIds) {
            recalculatePlayerDiscipline(playerId, tenantId, settings);
        }
    }

    void recalculatePlayerDiscipline(UUID playerId, UUID tenantId, TenantSettings settings) {
        if (playerTournamentSuspensionRepository == null) return;

        Player player = playerRepository.findById(playerId).orElse(null);
        if (player == null) return;

        List<MatchEvent> allEvents = matchEventRepository.findEventsWithMatchDetailsByPlayerId(playerId);
        List<MatchEvent> tenantFinishedEvents = allEvents == null ? List.of() : allEvents.stream()
                .filter(e -> e.getMatch() != null
                        && tenantId.equals(e.getMatch().getTenantId())
                        && e.getMatch().getStatus() == Match.MatchStatus.FINISHED)
                .toList();

        Set<UUID> teamIds = new HashSet<>();
        for (MatchEvent e : tenantFinishedEvents) {
            if (e.getTeam() != null && e.getTeam().getId() != null) {
                teamIds.add(e.getTeam().getId());
            }
        }
        if (seasonRosterRepository != null) {
            List<com.leagueos.modules.registration.domain.SeasonRoster> rosters = seasonRosterRepository.findByPlayerId(playerId);
            if (rosters != null) {
                for (var r : rosters) {
                    if (tenantId.equals(r.getTenantId()) && r.getTeam() != null && r.getTeam().getId() != null) {
                        teamIds.add(r.getTeam().getId());
                    }
                }
            }
        }

        Map<UUID, List<MatchEvent>> eventsByMatch = tenantFinishedEvents.stream()
                .collect(Collectors.groupingBy(e -> e.getMatch().getId()));

        List<Match> finishedTeamMatches = teamIds.isEmpty()
                ? List.of()
                : matchRepository.findFinishedMatchesByTeamIdsAndTenant(teamIds, tenantId);

        List<Match> sortedMatches = new ArrayList<>(finishedTeamMatches == null ? List.of() : finishedTeamMatches);
        sortedMatches.sort(Comparator
                .comparing((Match m) -> m.getMatchDate() != null ? m.getMatchDate() : m.getCreatedAt(),
                        Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(m -> m.getMatchday() != null ? m.getMatchday() : 0)
                .thenComparing(Match::getCreatedAt, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(Match::getId, Comparator.nullsLast(Comparator.naturalOrder())));

        int cardsPerSuspension = settings.getYellowCardsPerSuspension() > 0 ? settings.getYellowCardsPerSuspension() : 5;
        int maxAllowed = settings.getMaxAccumulatedSuspensionMatchdays() > 0 ? settings.getMaxAccumulatedSuspensionMatchdays() : 12;

        int effectiveYellows = 0;
        int totalAssigned = 0;
        List<com.leagueos.modules.registration.domain.PlayerTournamentSuspension> created = new ArrayList<>();

        for (Match m : sortedMatches) {
            // 1. Serve 1 match on active non-ban suspensions (covers regular, playoff, Copa, and default/forfeit)
            for (var pts : created) {
                if (!pts.isTournamentBanned() && pts.getRemainingMatches() > 0) {
                    pts.setRemainingMatches(pts.getRemainingMatches() - 1);
                }
            }

            // 2. Apply disciplinary events occurring in this match
            List<MatchEvent> mEvents = eventsByMatch.getOrDefault(m.getId(), List.of());
            List<MatchEvent> reds = mEvents.stream()
                    .filter(e -> e.getEventType() == MatchEvent.MatchEventType.RED_CARD)
                    .toList();

            if (!reds.isEmpty()) {
                // Any yellow card in the same match as a red card is absorbed and does NOT count
                for (MatchEvent red : reds) {
                    int duration = red.getSuspensionMatchdays() != null ? red.getSuspensionMatchdays() : 1;
                    com.leagueos.modules.registration.domain.PlayerTournamentSuspension pts = new com.leagueos.modules.registration.domain.PlayerTournamentSuspension();
                    pts.setTenantId(tenantId);
                    pts.setPlayer(player);
                    pts.setSeason(m.getSeason());
                    pts.setSourceMatch(m);
                    pts.setTotalMatchesAssigned(duration);
                    pts.setRemainingMatches(duration);
                    pts.setSuspendedUntilMatchday(null);
                    pts.setReason(red.getNotes() != null && !red.getNotes().isBlank() ? red.getNotes() : "Tarjeta Roja");
                    created.add(pts);
                    totalAssigned += duration;
                }
            } else {
                long yellowCount = mEvents.stream()
                        .filter(e -> e.getEventType() == MatchEvent.MatchEventType.YELLOW_CARD)
                        .count();
                for (long i = 0; i < yellowCount; i++) {
                    effectiveYellows++;
                    if (effectiveYellows % cardsPerSuspension == 0) {
                        com.leagueos.modules.registration.domain.PlayerTournamentSuspension pts = new com.leagueos.modules.registration.domain.PlayerTournamentSuspension();
                        pts.setTenantId(tenantId);
                        pts.setPlayer(player);
                        pts.setSeason(m.getSeason());
                        pts.setSourceMatch(m);
                        pts.setTotalMatchesAssigned(1);
                        pts.setRemainingMatches(1);
                        pts.setSuspendedUntilMatchday(null);
                        pts.setReason("Acumulación de " + effectiveYellows + " tarjetas amarillas");
                        created.add(pts);
                        totalAssigned += 1;
                    }
                }
            }
        }

        // 3. Rule of 12 check (includes both red cards and yellow-card accumulation suspensions)
        if (totalAssigned >= maxAllowed && !created.isEmpty()) {
            var last = created.get(created.size() - 1);
            com.leagueos.modules.registration.domain.PlayerTournamentSuspension ban = new com.leagueos.modules.registration.domain.PlayerTournamentSuspension();
            ban.setTenantId(tenantId);
            ban.setPlayer(player);
            ban.setSeason(last.getSeason());
            ban.setSourceMatch(last.getSourceMatch());
            ban.setRemainingMatches(999);
            ban.setTotalMatchesAssigned(999);
            ban.setSuspendedUntilMatchday(null);
            ban.setReason("Suspendido por acumular " + totalAssigned + " partidos de suspensión (Regla de 12)");
            ban.setTournamentBanned(true);
            created.add(ban);
        }

        playerTournamentSuspensionRepository.deleteByPlayerIdAndTenantId(playerId, tenantId);
        playerTournamentSuspensionRepository.flush();
        if (!created.isEmpty()) {
            playerTournamentSuspensionRepository.saveAll(created);
        }

        boolean isBanned = created.stream().anyMatch(com.leagueos.modules.registration.domain.PlayerTournamentSuspension::isTournamentBanned);
        int remainingTotal = created.stream()
                .filter(pts -> !pts.isTournamentBanned())
                .mapToInt(com.leagueos.modules.registration.domain.PlayerTournamentSuspension::getRemainingMatches)
                .sum();
        player.setSuspendedUntilMatchday((isBanned || remainingTotal > 0) ? Integer.MAX_VALUE : null);
        playerRepository.save(player);
    }
}
