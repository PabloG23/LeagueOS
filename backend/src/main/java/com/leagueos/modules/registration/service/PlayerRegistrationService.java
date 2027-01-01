package com.leagueos.modules.registration.service;

import com.leagueos.modules.league.domain.Person;
import com.leagueos.modules.league.domain.Season;
import com.leagueos.modules.league.domain.SeasonStatus;
import com.leagueos.modules.league.domain.Team;
import com.leagueos.modules.league.persistence.PersonRepository;
import com.leagueos.modules.league.persistence.SeasonRepository;
import com.leagueos.modules.league.persistence.TeamRepository;
import com.leagueos.modules.registration.api.dto.BatchPlayerRegistrationRequest;
import com.leagueos.modules.registration.api.dto.PlayerRegistrationRequest;
import com.leagueos.modules.registration.api.dto.PlayerResponse;
import com.leagueos.modules.registration.domain.Player;
import com.leagueos.modules.registration.domain.PlayerStatus;
import com.leagueos.modules.registration.domain.SeasonRoster;
import com.leagueos.modules.registration.persistence.PlayerRepository;
import com.leagueos.modules.registration.persistence.SeasonRosterRepository;
import com.leagueos.modules.tenant.domain.TenantSettings;
import com.leagueos.modules.tenant.service.TenantSettingsService;
import com.leagueos.shared.domain.exception.BusinessRuleException;
import com.leagueos.shared.domain.exception.ResourceNotFoundException;
import com.leagueos.shared.util.NameUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PlayerRegistrationService {

    private final PlayerRepository playerRepository;
    private final SeasonRepository seasonRepository;
    private final TeamRepository teamRepository;
    private final PersonRepository personRepository;
    private final TenantSettingsService tenantSettingsService;
    private final SeasonRosterRepository seasonRosterRepository;
    private final com.leagueos.modules.competition.persistence.MatchEventRepository matchEventRepository;
    private final com.leagueos.modules.media.service.StorageService storageService;
    private final com.leagueos.modules.registration.persistence.PlayerTournamentSuspensionRepository playerTournamentSuspensionRepository;
    private final PlayerLeagueBanService playerLeagueBanService;

    @Transactional
    public void activatePlayer(UUID playerId, UUID expectedTeamId, Integer newJerseyNumber) {
        Season activeSeason = getActiveSeason();

        SeasonRoster roster = seasonRosterRepository.findByPlayerIdAndSeasonId(playerId, activeSeason.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Player is not assigned to a team in the active season"));

        if (expectedTeamId != null && (roster.getTeam() == null || !expectedTeamId.equals(roster.getTeam().getId()))) {
            throw new AccessDeniedException("No tienes permisos para realizar esta acción.");
        }

        int currentActivePlayers = seasonRosterRepository.countByTeamIdAndSeasonIdAndStatus(
                roster.getTeam().getId(),
                activeSeason.getId(),
                PlayerStatus.ACTIVE
        );

        if (!canCurrentUserExceedLimit()) {
            if (currentActivePlayers >= activeSeason.getMaxActivePlayersPerTeam()) {
                throw new BusinessRuleException(
                        "El equipo ya ha alcanzado el límite máximo de " + activeSeason.getMaxActivePlayersPerTeam() + " jugadores activos."
                );
            }
        }

        // Validate and assign jersey number
        Integer targetJersey = newJerseyNumber != null ? newJerseyNumber : roster.getJerseyNumber();
        TenantSettings settings = tenantSettingsService.getCurrentSettings();

        if (settings != null && settings.isRequireJerseyNumbers() && targetJersey == null) {
            throw new BusinessRuleException("El número de playera/dorsal es obligatorio para reactivar al jugador.");
        }

        if (targetJersey != null) {
            List<SeasonRoster> teamRosters = seasonRosterRepository.findByTeamIdAndSeasonId(roster.getTeam().getId(), activeSeason.getId());
            boolean jerseyConflict = teamRosters.stream()
                    .filter(r -> !r.getId().equals(roster.getId()))
                    .filter(r -> r.getStatus() == PlayerStatus.ACTIVE)
                    .anyMatch(r -> targetJersey.equals(r.getJerseyNumber()));

            if (jerseyConflict) {
                throw new BusinessRuleException("El dorsal " + targetJersey + " ya está ocupado por otro jugador activo en el equipo. Por favor, asigna otro número.");
            }
            roster.setJerseyNumber(targetJersey);
        }

        roster.setStatus(PlayerStatus.ACTIVE);
        seasonRosterRepository.save(roster);
    }

    @Transactional
    public void activatePlayer(UUID playerId, UUID expectedTeamId) {
        activatePlayer(playerId, expectedTeamId, null);
    }

    @Transactional
    public void activatePlayer(UUID playerId) {
        activatePlayer(playerId, null, null);
    }

    @Transactional
    public void deactivatePlayer(UUID playerId, UUID expectedTeamId) {
        Season activeSeason = getActiveSeason();

        SeasonRoster roster = seasonRosterRepository.findByPlayerIdAndSeasonId(playerId, activeSeason.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Player roster not found for active season"));

        if (expectedTeamId != null && (roster.getTeam() == null || !expectedTeamId.equals(roster.getTeam().getId()))) {
            throw new AccessDeniedException("No tienes permisos para realizar esta acción.");
        }

        roster.setStatus(PlayerStatus.INACTIVE);
        seasonRosterRepository.save(roster);
    }

    @Transactional
    public void deactivatePlayer(UUID playerId) {
        deactivatePlayer(playerId, null);
    }

    @Transactional
    public void discardPlayerRoster(UUID playerId, UUID expectedTeamId) {
        Season activeSeason = getActiveSeason();

        SeasonRoster roster = seasonRosterRepository.findByPlayerIdAndSeasonId(playerId, activeSeason.getId())
                .orElseThrow(() -> new ResourceNotFoundException("El jugador no está asignado a la temporada activa"));

        if (expectedTeamId != null && (roster.getTeam() == null || !expectedTeamId.equals(roster.getTeam().getId()))) {
            throw new AccessDeniedException("No tienes permisos para realizar esta acción.");
        }

        if (roster.getStatus() != PlayerStatus.PENDING_VERIFICATION) {
            int matchCount = matchEventRepository.countDistinctMatchesByPlayerId(playerId);
            if (matchCount > 0) {
                throw new BusinessRuleException("No se puede eliminar un jugador que ya tiene participación en partidos oficiales.");
            }
        }

        Player player = roster.getPlayer();
        seasonRosterRepository.delete(roster);
        seasonRosterRepository.flush();

        if (player != null && seasonRosterRepository.findByPlayerId(player.getId()).isEmpty()) {
            Person person = player.getPerson();
            playerRepository.delete(player);
            if (person != null && playerRepository.findByPersonId(person.getId()).isEmpty()) {
                personRepository.delete(person);
            }
        }
    }

    @Transactional
    public void discardPlayerRoster(UUID playerId) {
        discardPlayerRoster(playerId, null);
    }

    @Transactional(readOnly = true)
    public void validateRegistrationPreconditions(PlayerRegistrationRequest request, UUID defaultTeamId, UUID tenantId) {
        if (request.getFirstName() == null || request.getFirstName().trim().isEmpty()) {
            throw new BusinessRuleException("El nombre del jugador es obligatorio.");
        }

        UUID teamId = request.getTeamId() != null ? request.getTeamId() : defaultTeamId;
        String firstName = normalizeUpperCase(request.getFirstName());
        String lastName = normalizeUpperCase(request.getLastName());
        TenantSettings settings = tenantSettingsService.getCurrentSettings();

        boolean isForeign = Boolean.TRUE.equals(request.getIsForeign());

        // Step 1: Early CURP validation and requirement check (foreign players do not require CURP, but can optionally provide it)
        if (request.getCurp() != null && !request.getCurp().trim().isEmpty()) {
            String curpUpper = request.getCurp().trim().toUpperCase();
            if (!CurpUtils.isValid(curpUpper)) {
                throw new BusinessRuleException("El CURP ingresado ('" + curpUpper + "') no tiene un formato válido o su dígito verificador es incorrecto.");
            }
            request.setCurp(curpUpper);
        } else if (!isForeign && settings.isRequireCurp()) {
            throw new BusinessRuleException("El CURP es obligatorio para registrar jugadores en esta liga.");
        }

        // Step 1b: League blacklist hard rejection (cross-team, cross-season)
        if (playerLeagueBanService != null && settings.isEnableLeagueBlacklist()) {
            playerLeagueBanService.assertNotBanned(tenantId, null, null, request.getCurp(), firstName, lastName);
        }

        if (teamId != null) {
            Team team = teamRepository.findById(teamId)
                    .orElseThrow(() -> new ResourceNotFoundException("Team not found"));
            Season activeSeason = getActiveSeason();
            List<SeasonRoster> existingRosters = seasonRosterRepository.findByTeamIdAndSeasonId(teamId, activeSeason.getId());

            // Step 2: Check if player already exists and is active in the same team
            Optional<SeasonRoster> existingRosterOpt = existingRosters.stream()
                    .filter(r -> {
                        Person p = r.getPlayer() != null ? r.getPlayer().getPerson() : null;
                        if (p == null) return false;
                        if (request.getCurp() != null && !request.getCurp().isBlank() && request.getCurp().equalsIgnoreCase(p.getCurp())) {
                            return true;
                        }
                        return buildFullNameKey(firstName, lastName).equalsIgnoreCase(
                                buildFullNameKey(normalizeUpperCase(p.getFirstName()), normalizeUpperCase(p.getLastName())));
                    })
                    .findFirst();

            if (existingRosterOpt.isPresent()) {
                SeasonRoster existingRoster = existingRosterOpt.get();
                String fullName = firstName + (lastName != null && !lastName.isBlank() ? " " + lastName : "");
                if (existingRoster.getStatus() == PlayerStatus.ACTIVE) {
                    throw new BusinessRuleException("El jugador '" + fullName + "' ya se encuentra registrado y activo en este equipo.");
                } else if (existingRoster.getStatus() == PlayerStatus.INACTIVE) {
                    throw new BusinessRuleException("El jugador '" + fullName + "' ya existe en la plantilla de este equipo (actualmente Inactivo). Puedes reactivarlo directamente desde la lista de jugadores.");
                }
            }

            // Step 3: Validate duplicate across different teams in the active season
            if (!settings.isAllowMultipleTeamsPerPlayer()) {
                List<SeasonRoster> allSeasonRosters = seasonRosterRepository.findBySeasonId(activeSeason.getId());
                Optional<SeasonRoster> conflict = allSeasonRosters.stream()
                        .filter(r -> !r.getTeam().getId().equals(teamId)) // excluding current team
                        .filter(r -> {
                            Person p = r.getPlayer() != null ? r.getPlayer().getPerson() : null;
                            if (p == null) return false;
                            if (request.getCurp() != null && !request.getCurp().isBlank() && request.getCurp().equalsIgnoreCase(p.getCurp())) {
                                return true;
                            }
                            return buildFullNameKey(firstName, lastName).equalsIgnoreCase(
                                    buildFullNameKey(normalizeUpperCase(p.getFirstName()), normalizeUpperCase(p.getLastName())));
                        })
                        .findFirst();
                if (conflict.isPresent()) {
                    String conflictTeamName = conflict.get().getTeam() != null ? conflict.get().getTeam().getName() : "otro equipo";
                    throw new BusinessRuleException("El jugador ya está registrado en el equipo '" + conflictTeamName + "'. No se permite registrar al mismo jugador en múltiples equipos de esta liga.");
                }
            }

            long currentActiveCount = existingRosters.stream()
                    .filter(r -> r.getStatus() == PlayerStatus.ACTIVE)
                    .count();
            validateActivePlayerLimit(activeSeason, teamId, (int) currentActiveCount, 1);

            if (settings.isRequireJerseyNumbers()) {
                if (request.getJerseyNumber() == null) {
                    throw new BusinessRuleException("El número de playera/dorsal es obligatorio.");
                }
                Set<Integer> existingJerseys = extractActiveJerseySet(existingRosters);
                if (existingJerseys.contains(request.getJerseyNumber())) {
                    throw new BusinessRuleException("El dorsal " + request.getJerseyNumber() + " ya está ocupado por otro jugador en el equipo.");
                }
            } else if (request.getJerseyNumber() != null) {
                Set<Integer> existingJerseys = extractActiveJerseySet(existingRosters);
                if (existingJerseys.contains(request.getJerseyNumber())) {
                    throw new BusinessRuleException("El dorsal " + request.getJerseyNumber() + " ya está ocupado por otro jugador en el equipo.");
                }
            }
        }
    }

    @Transactional
    public PlayerResponse registerPlayer(PlayerRegistrationRequest request, UUID defaultTeamId, UUID tenantId) {
        validateRegistrationPreconditions(request, defaultTeamId, tenantId);

        UUID teamId = request.getTeamId() != null ? request.getTeamId() : defaultTeamId;
        Team team = teamId != null ? teamRepository.findById(teamId).orElse(null) : null;

        String firstName = normalizeUpperCase(request.getFirstName());
        String lastName = normalizeUpperCase(request.getLastName());

        if (request.getCurp() != null && !request.getCurp().trim().isEmpty()) {
            request.setCurp(request.getCurp().trim().toUpperCase());
        } else {
            request.setCurp(null);
        }

        Season activeSeason = null;
        if (team != null) {
            activeSeason = getActiveSeason();
            List<SeasonRoster> existingRosters = seasonRosterRepository.findByTeamIdAndSeasonId(teamId, activeSeason.getId());

            Optional<SeasonRoster> existingRosterOpt = existingRosters.stream()
                    .filter(r -> {
                        Person p = r.getPlayer() != null ? r.getPlayer().getPerson() : null;
                        if (p == null) return false;
                        if (request.getCurp() != null && !request.getCurp().isBlank() && request.getCurp().equalsIgnoreCase(p.getCurp())) {
                            return true;
                        }
                        return buildFullNameKey(firstName, lastName).equalsIgnoreCase(
                                buildFullNameKey(normalizeUpperCase(p.getFirstName()), normalizeUpperCase(p.getLastName())));
                    })
                    .findFirst();

            if (existingRosterOpt.isPresent()) {
                SeasonRoster existingRoster = existingRosterOpt.get();
                if (existingRoster.getStatus() == PlayerStatus.PENDING_VERIFICATION) {
                    return verifyPlayer(existingRoster.getPlayer().getId(), request, tenantId);
                }
            }
        }

        Person person = buildAndSavePerson(firstName, lastName, request.getCurp(), request.getBirthDate(), request.getProfilePhotoUrl(), tenantId);
        Player player = buildAndSavePlayer(person, tenantId);

        if (team != null && activeSeason != null) {
            SeasonRoster roster = buildRoster(player, team, activeSeason, request.getJerseyNumber(), PlayerStatus.ACTIVE, tenantId);
            seasonRosterRepository.save(roster);
            return mapToResponse(player, roster);
        }

        return mapToResponse(player, null);
    }

    @Transactional
    public List<PlayerResponse> registerPlayersBatch(List<BatchPlayerRegistrationRequest> requests, UUID teamId, UUID tenantId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new ResourceNotFoundException("Team not found"));

        Season activeSeason = getActiveSeason();
        TenantSettings settings = tenantSettingsService.getCurrentSettings();
        List<SeasonRoster> existingRosters = seasonRosterRepository.findByTeamIdAndSeasonId(teamId, activeSeason.getId());

        List<BatchPlayerRegistrationRequest> validRequests = requests.stream()
                .filter(r -> r.getFirstName() != null && !r.getFirstName().trim().isEmpty())
                .toList();

        if (validRequests.isEmpty()) {
            throw new BusinessRuleException("El archivo no contiene jugadores válidos.");
        }

        long currentActiveCount = existingRosters.stream().filter(r -> r.getStatus() == PlayerStatus.ACTIVE).count();
        if (!canCurrentUserExceedLimit()) {
            if (currentActiveCount + validRequests.size() > activeSeason.getMaxActivePlayersPerTeam()) {
                throw new BusinessRuleException(
                        "El equipo ya ha alcanzado el límite máximo de " + activeSeason.getMaxActivePlayersPerTeam() + " jugadores activos."
                );
            }
        }

        // Sets for O(1) duplicate and blacklist checks instead of per-row DB round-trips
        Set<String> knownNames = extractNamesSet(existingRosters);
        Set<Integer> activeJerseys = extractActiveJerseySet(existingRosters);
        PlayerLeagueBanService.ActiveBanIndex activeBanIndex =
                (playerLeagueBanService != null && settings.isEnableLeagueBlacklist())
                        ? playerLeagueBanService.loadActiveBanIndex(tenantId)
                        : PlayerLeagueBanService.ActiveBanIndex.EMPTY;

        List<SeasonRoster> pendingRosters = new ArrayList<>(validRequests.size());
        List<PlayerResponse> responses = new ArrayList<>(validRequests.size());

        for (BatchPlayerRegistrationRequest request : validRequests) {
            String firstName = normalizeUpperCase(request.getFirstName());
            String lastName = normalizeUpperCase(request.getLastName());
            String nameKey = buildFullNameKey(firstName, lastName);

            if (!knownNames.add(nameKey)) {
                throw new BusinessRuleException("El jugador '" + firstName + " " + lastName + "' ya existe en el equipo.");
            }

            if (playerLeagueBanService != null && !activeBanIndex.isEmpty()) {
                playerLeagueBanService.assertNotBannedWithIndex(activeBanIndex, request.getCurp(), firstName, lastName);
            }

            boolean isForeign = Boolean.TRUE.equals(request.getIsForeign());
            if (request.getCurp() != null && !request.getCurp().trim().isEmpty()) {
                String curpUpper = request.getCurp().trim().toUpperCase();
                if (!CurpUtils.isValid(curpUpper)) {
                    throw new BusinessRuleException("El CURP ingresado ('" + curpUpper + "') para '" + firstName + " " + lastName + "' no es válido o su dígito verificador es incorrecto.");
                }
                request.setCurp(curpUpper);
            } else {
                request.setCurp(null);
            }

            if (!settings.isAllowMultipleTeamsPerPlayer()) {
                List<SeasonRoster> allSeasonRosters = seasonRosterRepository.findBySeasonId(activeSeason.getId());
                Optional<SeasonRoster> conflict = allSeasonRosters.stream()
                        .filter(r -> !r.getTeam().getId().equals(teamId))
                        .filter(r -> {
                            Person p = r.getPlayer() != null ? r.getPlayer().getPerson() : null;
                            if (p == null) return false;
                            if (request.getCurp() != null && !request.getCurp().isBlank() && request.getCurp().equalsIgnoreCase(p.getCurp())) {
                                return true;
                            }
                            return buildFullNameKey(firstName, lastName).equalsIgnoreCase(
                                    buildFullNameKey(normalizeUpperCase(p.getFirstName()), normalizeUpperCase(p.getLastName())));
                        })
                        .findFirst();
                if (conflict.isPresent()) {
                    String conflictTeamName = conflict.get().getTeam() != null ? conflict.get().getTeam().getName() : "otro equipo";
                    throw new BusinessRuleException("El jugador '" + firstName + " " + lastName + "' ya está registrado en el equipo '" + conflictTeamName + "'. No se permite registrar al mismo jugador en múltiples equipos de esta liga.");
                }
            }

            if (request.getJerseyNumber() != null) {
                if (!activeJerseys.add(request.getJerseyNumber())) {
                    throw new BusinessRuleException("El dorsal " + request.getJerseyNumber() + " ya está ocupado por otro jugador en el equipo.");
                }
            }

            Person person = buildAndSavePerson(firstName, lastName.isEmpty() ? null : lastName, request.getCurp(), request.getBirthDate(), null, tenantId);
            Player player = buildAndSavePlayer(person, tenantId);
            SeasonRoster roster = buildRoster(player, team, activeSeason, request.getJerseyNumber(), PlayerStatus.PENDING_VERIFICATION, tenantId);
            pendingRosters.add(roster);

            responses.add(mapToResponse(player, roster));
        }

        seasonRosterRepository.saveAll(pendingRosters);
        return responses;
    }

    @Transactional(readOnly = true)
    public void validateVerificationPreconditions(UUID playerId, PlayerRegistrationRequest request, UUID tenantId) {
        Season activeSeason = getActiveSeason();
        SeasonRoster roster = seasonRosterRepository.findByPlayerIdAndSeasonId(playerId, activeSeason.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Player is not assigned to a team in the active season"));

        UUID teamId = roster.getTeam().getId();
        TenantSettings settings = tenantSettingsService.getCurrentSettings();

        String firstName = normalizeUpperCase(request.getFirstName());
        String lastName = normalizeUpperCase(request.getLastName());
        String curpUpper = request.getCurp() != null ? request.getCurp().trim().toUpperCase() : null;

        // Validate that the identity on the document matches the registered pending player
        Person existingPerson = roster.getPlayer() != null ? roster.getPlayer().getPerson() : null;
        if (existingPerson != null && existingPerson.getFirstName() != null && !existingPerson.getFirstName().isBlank()) {
            boolean nameMatches = NameUtils.isNameCompatible(
                    existingPerson.getFirstName(),
                    existingPerson.getLastName(),
                    firstName,
                    lastName
            );
            if (!nameMatches) {
                String existingFullName = (existingPerson.getFirstName() + " " + (existingPerson.getLastName() != null ? existingPerson.getLastName() : "")).trim();
                String scannedFullName = (firstName + " " + (lastName != null ? lastName : "")).trim();
                throw new BusinessRuleException(
                        "El nombre en la identificación ('" + scannedFullName + "') no coincide con el jugador registrado en la plantilla ('" + existingFullName + "')."
                );
            }
        }

        if (curpUpper != null && !curpUpper.isEmpty()) {
            if (!CurpUtils.isValid(curpUpper)) {
                throw new BusinessRuleException("El CURP extraído ('" + curpUpper + "') no tiene un formato válido o su dígito verificador es incorrecto.");
            }
        } else if (settings.isRequireCurp() && !Boolean.TRUE.equals(request.getIsForeign())) {
            throw new BusinessRuleException("El CURP es obligatorio para verificar y activar al jugador.");
        }

        // Validate multi-team conflict across the league
        if (!settings.isAllowMultipleTeamsPerPlayer()) {
            List<SeasonRoster> allSeasonRosters = seasonRosterRepository.findBySeasonId(activeSeason.getId());
            Optional<SeasonRoster> conflict = allSeasonRosters.stream()
                    .filter(r -> !r.getTeam().getId().equals(teamId))
                    .filter(r -> {
                        Person p = r.getPlayer() != null ? r.getPlayer().getPerson() : null;
                        if (p == null) return false;
                        if (curpUpper != null && !curpUpper.isBlank() && curpUpper.equalsIgnoreCase(p.getCurp())) {
                            return true;
                        }
                        return buildFullNameKey(firstName, lastName).equalsIgnoreCase(
                                buildFullNameKey(normalizeUpperCase(p.getFirstName()), normalizeUpperCase(p.getLastName())));
                    })
                    .findFirst();
            if (conflict.isPresent()) {
                String conflictTeamName = conflict.get().getTeam() != null ? conflict.get().getTeam().getName() : "otro equipo";
                throw new BusinessRuleException("El jugador ya está registrado en el equipo '" + conflictTeamName + "'. No se permite registrar al mismo jugador en múltiples equipos de esta liga.");
            }
        }

        // Validate duplicate against other ACTIVE players in the SAME team
        List<SeasonRoster> sameTeamRosters = seasonRosterRepository.findByTeamIdAndSeasonId(teamId, activeSeason.getId());
        boolean duplicateInTeam = sameTeamRosters.stream()
                .filter(r -> !r.getPlayer().getId().equals(playerId))
                .filter(r -> r.getStatus() == PlayerStatus.ACTIVE)
                .anyMatch(r -> {
                    Person p = r.getPlayer() != null ? r.getPlayer().getPerson() : null;
                    if (p == null) return false;
                    if (curpUpper != null && !curpUpper.isBlank() && curpUpper.equalsIgnoreCase(p.getCurp())) {
                        return true;
                    }
                    return buildFullNameKey(firstName, lastName).equalsIgnoreCase(
                            buildFullNameKey(normalizeUpperCase(p.getFirstName()), normalizeUpperCase(p.getLastName())));
                });
        if (duplicateInTeam) {
            throw new BusinessRuleException("Ya existe otro jugador activo registrado con los mismos datos en este equipo.");
        }

        // Validate jersey number uniqueness against other players in the team
        if (request.getJerseyNumber() != null) {
            boolean jerseyTaken = sameTeamRosters.stream()
                    .filter(r -> !r.getPlayer().getId().equals(playerId))
                    .filter(r -> r.getStatus() != PlayerStatus.INACTIVE)
                    .anyMatch(r -> request.getJerseyNumber().equals(r.getJerseyNumber()));
            if (jerseyTaken) {
                throw new BusinessRuleException("El dorsal " + request.getJerseyNumber() + " ya está ocupado por otro jugador en el equipo.");
            }
        }

        // Validate active player limit before activating the player
        long currentActiveCount = sameTeamRosters.stream()
                .filter(r -> r.getStatus() == PlayerStatus.ACTIVE)
                .count();
        validateActivePlayerLimit(activeSeason, teamId, (int) currentActiveCount, 1);
    }

    @Transactional
    public PlayerResponse verifyPlayer(UUID playerId, PlayerRegistrationRequest request, UUID tenantId) {
        validateVerificationPreconditions(playerId, request, tenantId);

        Player player = playerRepository.findById(playerId)
                .orElseThrow(() -> new ResourceNotFoundException("Player not found"));
        
        Person person = player.getPerson();
        if (request.getCurp() != null && !request.getCurp().trim().isEmpty()) {
            person.setCurp(request.getCurp().trim().toUpperCase());
        }
        person.setFirstName(normalizeUpperCase(request.getFirstName()));
        
        String lastName = request.getLastName();
        person.setLastName(lastName != null && lastName.isEmpty() ? null : normalizeUpperCase(lastName));
        
        if (request.getBirthDate() != null) {
            person.setBirthDate(request.getBirthDate());
        }
        if (request.getProfilePhotoUrl() != null) {
            String oldPhoto = person.getProfilePhotoUrl();
            if (oldPhoto != null && !oldPhoto.isBlank() && !oldPhoto.equals(request.getProfilePhotoUrl())) {
                storageService.deleteFile(oldPhoto);
            }
            person.setProfilePhotoUrl(request.getProfilePhotoUrl());
        }
        personRepository.save(person);

        Season activeSeason = getActiveSeason();
        SeasonRoster roster = seasonRosterRepository.findByPlayerIdAndSeasonId(playerId, activeSeason.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Player is not assigned to a team in the active season"));

        roster.setStatus(PlayerStatus.ACTIVE);
        if (request.getJerseyNumber() != null) {
            roster.setJerseyNumber(request.getJerseyNumber());
        }
        seasonRosterRepository.save(roster);

        return mapToResponse(player, roster);
    }

    @Transactional(readOnly = true)
    public List<PlayerResponse> getPlayersByTeam(UUID teamId) {
        Season season = getActiveSeason();
        if (season == null) {
            return List.of();
        }
        return getPlayersByTeamAndSeason(teamId, season.getId());
    }

    @Transactional(readOnly = true)
    public List<PlayerResponse> getPlayersByTeamAndSeason(UUID teamId, UUID seasonId) {
        List<SeasonRoster> rosters = seasonRosterRepository.findByTeamIdAndSeasonId(teamId, seasonId);
        TenantSettings settings = null;
        try {
            settings = tenantSettingsService.getCurrentSettings();
        } catch (Exception ignored) {
        }

        boolean useTournamentDiscipline = settings != null
                && settings.isEnableAccumulatedYellowSuspensions()
                && playerTournamentSuspensionRepository != null;

        java.util.Map<UUID, List<com.leagueos.modules.registration.domain.PlayerTournamentSuspension>> activeSuspensionsByPlayer = java.util.Collections.emptyMap();
        if (useTournamentDiscipline) {
            UUID tenantId = com.leagueos.shared.context.TenantContext.getCurrentTenant();
            List<com.leagueos.modules.registration.domain.PlayerTournamentSuspension> tenantSuspensions = tenantId != null
                    ? playerTournamentSuspensionRepository.findActiveSuspensionsByTenant(tenantId)
                    : playerTournamentSuspensionRepository.findActiveSuspensionsBySeason(seasonId);
            if (tenantSuspensions != null && !tenantSuspensions.isEmpty()) {
                activeSuspensionsByPlayer = tenantSuspensions.stream()
                        .filter(s -> s.getPlayer() != null && s.getPlayer().getId() != null)
                        .collect(Collectors.groupingBy(s -> s.getPlayer().getId()));
            }
        }

        final var suspensionsMap = activeSuspensionsByPlayer;
        return rosters.stream()
                .map(roster -> {
                    PlayerResponse response = mapToResponse(roster.getPlayer(), roster);
                    if (useTournamentDiscipline && roster.getPlayer() != null) {
                        List<com.leagueos.modules.registration.domain.PlayerTournamentSuspension> playerSuspensions =
                                suspensionsMap.getOrDefault(roster.getPlayer().getId(), List.of());
                        if (!playerSuspensions.isEmpty()) {
                            boolean banned = playerSuspensions.stream()
                                    .anyMatch(com.leagueos.modules.registration.domain.PlayerTournamentSuspension::isTournamentBanned);
                            int remainingTotal = playerSuspensions.stream()
                                    .filter(s -> !s.isTournamentBanned())
                                    .mapToInt(com.leagueos.modules.registration.domain.PlayerTournamentSuspension::getRemainingMatches)
                                    .sum();
                            String reason = playerSuspensions.stream()
                                    .filter(com.leagueos.modules.registration.domain.PlayerTournamentSuspension::isTournamentBanned)
                                    .map(com.leagueos.modules.registration.domain.PlayerTournamentSuspension::getReason)
                                    .findFirst()
                                    .orElse(playerSuspensions.get(playerSuspensions.size() - 1).getReason());

                            response.setTournamentBanned(banned);
                            response.setRemainingSuspensionMatches(banned ? 999 : remainingTotal);
                            response.setSuspendedUntilMatchday((banned || remainingTotal > 0) ? Integer.MAX_VALUE : null);
                            response.setSuspensionReason(reason);
                        } else {
                            response.setTournamentBanned(false);
                            response.setRemainingSuspensionMatches(0);
                            response.setSuspendedUntilMatchday(null);
                        }
                    }
                    return response;
                })
                .collect(Collectors.toList());
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    private Season getActiveSeason() {
        UUID tenantId = com.leagueos.shared.context.TenantContext.getCurrentTenant();
        if (tenantId != null) {
            List<Season> activeSeasons = seasonRepository.findByTenantIdAndStatus(tenantId, SeasonStatus.ACTIVE);
            if (!activeSeasons.isEmpty()) {
                return activeSeasons.get(0);
            }
            List<Season> tenantSeasons = seasonRepository.findByTenantId(tenantId);
            if (!tenantSeasons.isEmpty()) {
                return tenantSeasons.get(0);
            }
        }
        return seasonRepository.findFirstByStatus(SeasonStatus.ACTIVE)
                .orElseThrow(() -> new com.leagueos.shared.domain.exception.ResourceNotFoundException(
                        "No se encontró ningún torneo activo para la liga. Debes crear e iniciar un torneo antes de registrar jugadores."
                ));
    }

    private static String normalizeUpperCase(String value) {
        return value != null ? value.trim().toUpperCase() : "";
    }

    private static String buildFullNameKey(String firstName, String lastName) {
        return firstName + "|" + (lastName != null ? lastName : "");
    }

    private Set<String> extractNamesSet(List<SeasonRoster> rosters) {
        Set<String> set = new HashSet<>(rosters.size());
        for (SeasonRoster r : rosters) {
            if (r.getPlayer() != null && r.getPlayer().getPerson() != null) {
                String first = normalizeUpperCase(r.getPlayer().getPerson().getFirstName());
                String last = normalizeUpperCase(r.getPlayer().getPerson().getLastName());
                set.add(buildFullNameKey(first, last));
            }
        }
        return set;
    }

    private Set<Integer> extractActiveJerseySet(List<SeasonRoster> rosters) {
        Set<Integer> set = new HashSet<>();
        for (SeasonRoster r : rosters) {
            if (r.getStatus() != PlayerStatus.INACTIVE && r.getJerseyNumber() != null) {
                set.add(r.getJerseyNumber());
            }
        }
        return set;
    }

    private void validateActivePlayerLimit(Season season, UUID teamId, int current, int incoming) {
        if (!canCurrentUserExceedLimit()) {
            if (current + incoming > season.getMaxActivePlayersPerTeam()) {
                throw new BusinessRuleException(
                        "El equipo ya ha alcanzado el límite máximo de " + season.getMaxActivePlayersPerTeam() + " jugadores activos."
                );
            }
        }
    }

    private boolean canCurrentUserExceedLimit() {
        try {
            TenantSettings settings = tenantSettingsService.getCurrentSettings();
            if (settings == null || !settings.isAllowAdminExceedRosterLimit()) {
                return false;
            }
            org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getAuthorities() != null) {
                return auth.getAuthorities().stream()
                        .anyMatch(a -> a.getAuthority().equals("ROLE_LEAGUE_ADMIN"));
            }
        } catch (Exception ignored) {
        }
        return false;
    }

    private Person buildAndSavePerson(String firstName, String lastName, String curp, java.time.LocalDate birthDate, String photoUrl, UUID tenantId) {
        if (curp != null && !curp.isBlank()) {
            String curpUpper = curp.trim().toUpperCase();
            Optional<Person> existingOpt = personRepository.findByCurpAndTenantId(curpUpper, tenantId);
            if (existingOpt.isPresent()) {
                Person existing = existingOpt.get();
                existing.setFirstName(firstName);
                if (lastName != null && !lastName.isEmpty()) {
                    existing.setLastName(lastName);
                }
                if (birthDate != null) {
                    existing.setBirthDate(birthDate);
                }
                if (photoUrl != null && !photoUrl.isBlank()) {
                    existing.setProfilePhotoUrl(photoUrl);
                }
                return personRepository.save(existing);
            }
        }

        Person person = new Person();
        person.setFirstName(firstName);
        person.setLastName(lastName != null && lastName.isEmpty() ? null : lastName);
        person.setCurp(curp != null && !curp.isBlank() ? curp.trim().toUpperCase() : null);
        person.setBirthDate(birthDate);
        person.setProfilePhotoUrl(photoUrl);
        person.setTenantId(tenantId);
        return personRepository.save(person);
    }

    private Player buildAndSavePlayer(Person person, UUID tenantId) {
        if (person.getId() != null) {
            Optional<Player> existingPlayer = playerRepository.findByPersonId(person.getId());
            if (existingPlayer.isPresent()) {
                return existingPlayer.get();
            }
        }
        Player player = new Player();
        player.setPerson(person);
        player.setTenantId(tenantId);
        return playerRepository.save(player);
    }

    private SeasonRoster buildRoster(Player player, Team team, Season season, Integer jerseyNumber, PlayerStatus status, UUID tenantId) {
        SeasonRoster roster = new SeasonRoster();
        roster.setPlayer(player);
        roster.setTeam(team);
        roster.setSeason(season);
        roster.setStatus(status);
        roster.setJerseyNumber(jerseyNumber);
        roster.setTenantId(tenantId);
        return roster;
    }

    private PlayerResponse mapToResponse(Player player, SeasonRoster roster) {
        PlayerResponse response = new PlayerResponse();
        response.setId(player.getId());
        if (player.getPerson() != null) {
            response.setFirstName(player.getPerson().getFirstName());
            response.setLastName(player.getPerson().getLastName());
            response.setBirthDate(player.getPerson().getBirthDate());
            response.setCurp(player.getPerson().getCurp());
            String rawPhoto = player.getPerson().getProfilePhotoUrl();
            if (rawPhoto != null && !rawPhoto.isBlank()) {
                if (rawPhoto.startsWith("http://") || rawPhoto.startsWith("https://") || rawPhoto.startsWith("data:")) {
                    response.setProfilePhotoUrl(rawPhoto);
                } else {
                    try {
                        response.setProfilePhotoUrl(storageService.getSignedUrl(rawPhoto, 120));
                    } catch (Exception ignored) {
                        response.setProfilePhotoUrl(rawPhoto);
                    }
                }
            }
        }
        if (roster != null) {
            response.setStatus(roster.getStatus());
            response.setJerseyNumber(roster.getJerseyNumber());
            response.setTeamId(roster.getTeam().getId());
        }
        response.setSuspendedUntilMatchday(player.getSuspendedUntilMatchday());
        return response;
    }

    @Transactional(readOnly = true)
    public List<com.leagueos.modules.registration.api.dto.AdminPlayerDirectoryDTO> getPlayersDirectory(UUID explicitTenantId) {
        UUID tenantId = explicitTenantId != null ? explicitTenantId : com.leagueos.shared.context.TenantContext.getCurrentTenant();
        if (tenantId == null) {
            return List.of();
        }

        List<SeasonRoster> rosters = seasonRosterRepository.findByTenantId(tenantId);
        List<Object[]> eventCounts = matchEventRepository.countEventsGroupedByPlayerAndType(tenantId);
        List<Object[]> matchCounts = matchEventRepository.countMatchesGroupedByPlayer(tenantId);
        List<Object[]> effectiveYellowCounts = matchEventRepository.countEffectiveYellowCardsGroupedByPlayer(tenantId);

        java.util.Map<UUID, java.util.Map<com.leagueos.modules.competition.domain.MatchEvent.MatchEventType, Integer>> playerEventsMap = new java.util.HashMap<>();
        for (Object[] row : eventCounts) {
            UUID pId = (UUID) row[0];
            com.leagueos.modules.competition.domain.MatchEvent.MatchEventType type = (com.leagueos.modules.competition.domain.MatchEvent.MatchEventType) row[1];
            Number cnt = (Number) row[2];
            playerEventsMap.computeIfAbsent(pId, k -> new java.util.HashMap<>()).put(type, cnt != null ? cnt.intValue() : 0);
        }

        // Override YELLOW_CARD counts with effective yellow cards (excluding double-yellow expulsions)
        java.util.Map<UUID, Integer> effectiveYellowMap = new java.util.HashMap<>();
        if (effectiveYellowCounts != null) {
            for (Object[] row : effectiveYellowCounts) {
                UUID pId = (UUID) row[0];
                Number cnt = (Number) row[1];
                effectiveYellowMap.put(pId, cnt != null ? cnt.intValue() : 0);
            }
        }

        java.util.Map<UUID, Integer> playerMatchesMap = new java.util.HashMap<>();
        for (Object[] row : matchCounts) {
            UUID pId = (UUID) row[0];
            Number cnt = (Number) row[1];
            playerMatchesMap.put(pId, cnt != null ? cnt.intValue() : 0);
        }

        List<com.leagueos.modules.registration.api.dto.AdminPlayerDirectoryDTO> result = new ArrayList<>();

        for (SeasonRoster r : rosters) {
            Player p = r.getPlayer();
            if (p == null || p.getPerson() == null) continue;

            UUID playerId = p.getId();
            var eventMap = playerEventsMap.getOrDefault(playerId, java.util.Collections.emptyMap());

            int goals = eventMap.getOrDefault(com.leagueos.modules.competition.domain.MatchEvent.MatchEventType.GOAL, 0);
            int yellowCards = effectiveYellowMap.getOrDefault(playerId, 0);
            int redCards = eventMap.getOrDefault(com.leagueos.modules.competition.domain.MatchEvent.MatchEventType.RED_CARD, 0);
            int appearances = eventMap.getOrDefault(com.leagueos.modules.competition.domain.MatchEvent.MatchEventType.APPEARANCE, 0);

            int matchesPlayed = appearances > 0 ? appearances : playerMatchesMap.getOrDefault(playerId, 0);

            String rawPhoto = p.getProfilePhotoUrl();
            String signedPhoto = null;
            if (rawPhoto != null && !rawPhoto.isBlank()) {
                if (rawPhoto.startsWith("http://") || rawPhoto.startsWith("https://") || rawPhoto.startsWith("data:")) {
                    signedPhoto = rawPhoto;
                } else {
                    try {
                        signedPhoto = storageService.getSignedUrl(rawPhoto, 120);
                    } catch (Exception ignored) {
                        signedPhoto = rawPhoto;
                    }
                }
            }

            String teamLogo = r.getTeam() != null ? r.getTeam().getLogoUrl() : null;
            String signedTeamLogo = null;
            if (teamLogo != null && !teamLogo.isBlank()) {
                if (teamLogo.startsWith("http://") || teamLogo.startsWith("https://") || teamLogo.startsWith("data:")) {
                    signedTeamLogo = teamLogo;
                } else {
                    try {
                        signedTeamLogo = storageService.getSignedUrl(teamLogo, 120);
                    } catch (Exception ignored) {
                        signedTeamLogo = teamLogo;
                    }
                }
            }

            String firstName = p.getFirstName() != null ? p.getFirstName() : "";
            String lastName = p.getLastName() != null ? p.getLastName() : "";
            String fullName = (firstName + " " + lastName).trim();

            result.add(com.leagueos.modules.registration.api.dto.AdminPlayerDirectoryDTO.builder()
                    .id(p.getId())
                    .personId(p.getPerson().getId())
                    .firstName(firstName)
                    .lastName(lastName)
                    .fullName(fullName)
                    .curp(p.getPerson().getCurp())
                    .birthDate(p.getBirthDate())
                    .jerseyNumber(r.getJerseyNumber())
                    .profilePhotoUrl(rawPhoto)
                    .signedPhotoUrl(signedPhoto)
                    .status(r.getStatus() != null ? r.getStatus().name() : "ACTIVE")
                    .isActive(r.getStatus() == PlayerStatus.ACTIVE)
                    .teamId(r.getTeam() != null ? r.getTeam().getId() : null)
                    .teamName(r.getTeam() != null ? r.getTeam().getName() : "Sin equipo")
                    .teamLogoUrl(teamLogo)
                    .signedTeamLogoUrl(signedTeamLogo)
                    .matchesPlayed(matchesPlayed)
                    .goals(goals)
                    .yellowCards(yellowCards)
                    .redCards(redCards)
                    .suspendedUntilMatchday(p.getSuspendedUntilMatchday())
                    .build());
        }

        result.sort(java.util.Comparator.comparing(com.leagueos.modules.registration.api.dto.AdminPlayerDirectoryDTO::getFullName, String.CASE_INSENSITIVE_ORDER));
        return result;
    }
}
