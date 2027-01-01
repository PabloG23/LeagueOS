package com.leagueos.modules.registration.service;

import com.leagueos.modules.league.domain.Person;
import com.leagueos.modules.league.persistence.PersonRepository;
import com.leagueos.modules.registration.api.dto.PlayerLeagueBanRequest;
import com.leagueos.modules.registration.api.dto.PlayerLeagueBanResponse;
import com.leagueos.modules.registration.domain.BanStatus;
import com.leagueos.modules.registration.domain.BanType;
import com.leagueos.modules.registration.domain.Player;
import com.leagueos.modules.registration.domain.PlayerLeagueBan;
import com.leagueos.modules.registration.persistence.PlayerLeagueBanRepository;
import com.leagueos.modules.registration.persistence.PlayerRepository;
import com.leagueos.modules.tenant.domain.TenantSettings;
import com.leagueos.modules.tenant.service.TenantSettingsService;
import com.leagueos.shared.domain.exception.BusinessRuleException;
import com.leagueos.shared.domain.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PlayerLeagueBanService {

    private final PlayerLeagueBanRepository banRepository;
    private final PlayerRepository playerRepository;
    private final PersonRepository personRepository;
    private final TenantSettingsService tenantSettingsService;

    @Transactional(readOnly = true)
    public List<PlayerLeagueBanResponse> listBans(UUID tenantId, String statusFilter, String query) {
        LocalDate today = LocalDate.now();
        String normalizedQuery = NameNormalizationUtils.normalize(query);
        String filter = statusFilter != null ? statusFilter.trim().toUpperCase() : "ALL";

        return banRepository.findByTenantIdOrderByStartsAtDescCreatedAtDesc(tenantId).stream()
                .filter(ban -> matchesStatusFilter(ban, filter, today))
                .filter(ban -> matchesSearchQuery(ban, normalizedQuery))
                .map(ban -> toResponse(ban, today))
                .toList();
    }

    @Transactional
    public PlayerLeagueBanResponse createBan(UUID tenantId, PlayerLeagueBanRequest request, UUID adminUserId) {
        PlayerLeagueBan ban = new PlayerLeagueBan();
        ban.setTenantId(tenantId);
        ban.setStatus(BanStatus.ACTIVE);
        ban.setCreatedBy(adminUserId);
        applyRequest(ban, request);
        return toResponse(banRepository.save(ban), LocalDate.now());
    }

    @Transactional
    public PlayerLeagueBanResponse updateBan(UUID tenantId, UUID id, PlayerLeagueBanRequest request) {
        PlayerLeagueBan ban = banRepository.findByIdAndTenantId(id, tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Registro de lista negra no encontrado."));
        applyRequest(ban, request);
        return toResponse(banRepository.save(ban), LocalDate.now());
    }

    @Transactional
    public PlayerLeagueBanResponse liftBan(UUID tenantId, UUID id, String liftedReason, UUID adminUserId) {
        PlayerLeagueBan ban = banRepository.findByIdAndTenantId(id, tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Registro de lista negra no encontrado."));
        ban.setStatus(BanStatus.LIFTED);
        ban.setLiftedAt(LocalDateTime.now());
        ban.setLiftedBy(adminUserId);
        ban.setLiftedReason(trimToNull(liftedReason));
        return toResponse(banRepository.save(ban), LocalDate.now());
    }

    @Transactional
    public void deleteBan(UUID tenantId, UUID id) {
        PlayerLeagueBan ban = banRepository.findByIdAndTenantId(id, tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Registro de lista negra no encontrado."));
        banRepository.delete(ban);
    }

    /**
     * Hard rejection when the league blacklist feature flag is enabled.
     * Cascades: playerId -> personId -> curp -> normalizedName (cross-team, cross-season).
     */
    @Transactional(readOnly = true)
    public void assertNotBanned(UUID tenantId, UUID playerId, UUID personId, String curp, String firstName, String lastName) {
        if (tenantId == null) {
            return;
        }
        TenantSettings settings = tenantSettingsService.getCurrentSettings();
        if (settings == null || !settings.isEnableLeagueBlacklist()) {
            return;
        }

        LocalDate today = LocalDate.now();
        String fullName = NameNormalizationUtils.buildFullName(firstName, lastName);
        String normalizedName = NameNormalizationUtils.normalize(fullName);

        PlayerLeagueBan matched = findMatchingActiveBan(tenantId, playerId, personId, curp, normalizedName, today);
        if (matched != null) {
            throw new BusinessRuleException(buildRejectionMessage(matched, fullName));
        }
    }

    /**
     * Loads all active bans for the tenant once and builds O(1) lookup maps for batch registration validation.
     * Complexity: 1 DB query, O(B + N) time, O(B) space (instead of O(N) DB round-trips).
     */
    @Transactional(readOnly = true)
    public ActiveBanIndex loadActiveBanIndex(UUID tenantId) {
        if (tenantId == null) {
            return ActiveBanIndex.EMPTY;
        }
        TenantSettings settings = tenantSettingsService.getCurrentSettings();
        if (settings == null || !settings.isEnableLeagueBlacklist()) {
            return ActiveBanIndex.EMPTY;
        }
        List<PlayerLeagueBan> activeBans = banRepository.findAllActiveByTenantId(tenantId, LocalDate.now());
        if (activeBans.isEmpty()) {
            return ActiveBanIndex.EMPTY;
        }
        java.util.Map<String, PlayerLeagueBan> byCurp = new java.util.HashMap<>();
        java.util.Map<String, PlayerLeagueBan> byName = new java.util.HashMap<>();
        for (PlayerLeagueBan ban : activeBans) {
            if (ban.getCurp() != null && !ban.getCurp().isBlank()) {
                byCurp.putIfAbsent(ban.getCurp().trim().toUpperCase(), ban);
            }
            if (ban.getNormalizedName() != null && !ban.getNormalizedName().isBlank()) {
                byName.putIfAbsent(ban.getNormalizedName(), ban);
            }
        }
        return new ActiveBanIndex(byCurp, byName);
    }

    public void assertNotBannedWithIndex(ActiveBanIndex index, String curp, String firstName, String lastName) {
        if (index == null || index.isEmpty()) {
            return;
        }
        PlayerLeagueBan matched = null;
        if (curp != null && !curp.trim().isEmpty()) {
            matched = index.byCurp().get(curp.trim().toUpperCase());
        }
        String fullName = NameNormalizationUtils.buildFullName(firstName, lastName);
        if (matched == null) {
            String normalizedName = NameNormalizationUtils.normalize(fullName);
            if (!normalizedName.isEmpty()) {
                matched = index.byName().get(normalizedName);
            }
        }
        if (matched != null) {
            throw new BusinessRuleException(buildRejectionMessage(matched, fullName));
        }
    }

    public record ActiveBanIndex(
            java.util.Map<String, PlayerLeagueBan> byCurp,
            java.util.Map<String, PlayerLeagueBan> byName) {
        public static final ActiveBanIndex EMPTY = new ActiveBanIndex(java.util.Map.of(), java.util.Map.of());

        public boolean isEmpty() {
            return byCurp.isEmpty() && byName.isEmpty();
        }
    }

    private PlayerLeagueBan findMatchingActiveBan(
            UUID tenantId,
            UUID playerId,
            UUID personId,
            String curp,
            String normalizedName,
            LocalDate today) {

        if (playerId != null) {
            List<PlayerLeagueBan> byPlayer = banRepository.findActiveByTenantIdAndPlayerId(tenantId, playerId, today);
            if (!byPlayer.isEmpty()) {
                return byPlayer.get(0);
            }
        }
        if (personId != null) {
            List<PlayerLeagueBan> byPerson = banRepository.findActiveByTenantIdAndPersonId(tenantId, personId, today);
            if (!byPerson.isEmpty()) {
                return byPerson.get(0);
            }
        }
        if (curp != null && !curp.trim().isEmpty()) {
            List<PlayerLeagueBan> byCurp = banRepository.findActiveByTenantIdAndCurp(tenantId, curp.trim().toUpperCase(), today);
            if (!byCurp.isEmpty()) {
                return byCurp.get(0);
            }
        }
        if (!normalizedName.isEmpty()) {
            List<PlayerLeagueBan> byName = banRepository.findActiveByTenantIdAndNormalizedName(tenantId, normalizedName, today);
            if (!byName.isEmpty()) {
                return byName.get(0);
            }
        }
        return null;
    }

    private String buildRejectionMessage(PlayerLeagueBan ban, String attemptedName) {
        String displayName = (attemptedName != null && !attemptedName.isBlank()) ? attemptedName : ban.getFullName();
        String durationDetail;
        if (ban.getBanType() == BanType.PERMANENT) {
            durationDetail = "veto de por vida";
        } else if (ban.getBanType() == BanType.INDEFINITE) {
            durationDetail = "suspensión indefinida";
        } else if (ban.getEndsAt() != null) {
            durationDetail = "veto vigente hasta el " + ban.getEndsAt();
        } else {
            durationDetail = "veto vigente";
        }
        return "El jugador '" + displayName + "' no puede ser registrado porque se encuentra en la lista negra de la liga con ese nombre ("
                + durationDetail + "). Por favor contacta a la administración de la liga.";
    }

    private void applyRequest(PlayerLeagueBan ban, PlayerLeagueBanRequest request) {
        String fullName = request.getFullName() != null ? request.getFullName().trim() : "";

        Player linkedPlayer = null;
        if (request.getPlayerId() != null) {
            linkedPlayer = playerRepository.findById(request.getPlayerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Jugador no encontrado."));
            ban.setPlayer(linkedPlayer);
            if (linkedPlayer.getPerson() != null) {
                ban.setPerson(linkedPlayer.getPerson());
                if (fullName.isEmpty()) {
                    fullName = NameNormalizationUtils.buildFullName(
                            linkedPlayer.getPerson().getFirstName(),
                            linkedPlayer.getPerson().getLastName());
                }
            }
        } else {
            ban.setPlayer(null);
        }

        if (request.getPersonId() != null) {
            Person person = personRepository.findById(request.getPersonId())
                    .orElseThrow(() -> new ResourceNotFoundException("Persona no encontrada."));
            ban.setPerson(person);
            if (fullName.isEmpty()) {
                fullName = NameNormalizationUtils.buildFullName(person.getFirstName(), person.getLastName());
            }
        } else if (linkedPlayer == null) {
            ban.setPerson(null);
        }

        if (fullName.isEmpty()) {
            throw new BusinessRuleException("El nombre completo del jugador es obligatorio.");
        }

        BanType banType = request.getBanType() != null ? request.getBanType() : BanType.TEMPORARY;
        LocalDate startsAt = request.getStartsAt() != null ? request.getStartsAt() : LocalDate.now();
        Integer durationYears = null;
        LocalDate endsAt = null;

        if (banType == BanType.TEMPORARY) {
            if (request.getDurationYears() != null && request.getDurationYears() > 0) {
                durationYears = request.getDurationYears();
                endsAt = request.getEndsAt() != null ? request.getEndsAt() : startsAt.plusYears(durationYears);
            } else if (request.getEndsAt() != null) {
                endsAt = request.getEndsAt();
            } else {
                throw new BusinessRuleException("Para un veto temporal debes indicar los años de duración o la fecha de fin.");
            }
            if (endsAt.isBefore(startsAt)) {
                throw new BusinessRuleException("La fecha de fin no puede ser anterior a la fecha de inicio.");
            }
        }

        ban.setFullName(fullName);
        ban.setNormalizedName(NameNormalizationUtils.normalize(fullName));
        ban.setTeamNameSnapshot(trimToNull(request.getTeamNameSnapshot()));
        String curp = trimToNull(request.getCurp());
        ban.setCurp(curp != null ? curp.toUpperCase() : null);
        ban.setSourceMatchday(trimToNull(request.getSourceMatchday()));
        ban.setBanType(banType);
        ban.setDurationYears(durationYears);
        ban.setStartsAt(startsAt);
        ban.setEndsAt(endsAt);
        ban.setReason(trimToNull(request.getReason()));
    }

    private boolean matchesStatusFilter(PlayerLeagueBan ban, String filter, LocalDate today) {
        boolean enforced = ban.isCurrentlyEnforced(today);
        boolean expired = ban.getStatus() == BanStatus.ACTIVE && !enforced;
        return switch (filter) {
            case "ACTIVE" -> enforced;
            case "PERMANENT" -> enforced && (ban.getBanType() == BanType.PERMANENT || ban.getBanType() == BanType.INDEFINITE);
            case "EXPIRED" -> expired;
            case "LIFTED" -> ban.getStatus() == BanStatus.LIFTED;
            default -> true;
        };
    }

    private boolean matchesSearchQuery(PlayerLeagueBan ban, String normalizedQuery) {
        if (normalizedQuery.isEmpty()) {
            return true;
        }
        String team = NameNormalizationUtils.normalize(ban.getTeamNameSnapshot());
        String reason = NameNormalizationUtils.normalize(ban.getReason());
        String curp = NameNormalizationUtils.normalize(ban.getCurp());
        return ban.getNormalizedName().contains(normalizedQuery)
                || team.contains(normalizedQuery)
                || reason.contains(normalizedQuery)
                || curp.contains(normalizedQuery);
    }

    private PlayerLeagueBanResponse toResponse(PlayerLeagueBan ban, LocalDate today) {
        boolean enforced = ban.isCurrentlyEnforced(today);
        boolean expired = ban.getStatus() == BanStatus.ACTIVE && !enforced;
        return PlayerLeagueBanResponse.builder()
                .id(ban.getId())
                .playerId(ban.getPlayer() != null ? ban.getPlayer().getId() : null)
                .personId(ban.getPerson() != null ? ban.getPerson().getId() : null)
                .fullName(ban.getFullName())
                .teamNameSnapshot(ban.getTeamNameSnapshot())
                .curp(ban.getCurp())
                .sourceMatchday(ban.getSourceMatchday())
                .banType(ban.getBanType())
                .durationYears(ban.getDurationYears())
                .startsAt(ban.getStartsAt())
                .endsAt(ban.getEndsAt())
                .reason(ban.getReason())
                .status(ban.getStatus())
                .currentlyEnforced(enforced)
                .expired(expired)
                .liftedAt(ban.getLiftedAt())
                .liftedReason(ban.getLiftedReason())
                .createdAt(ban.getCreatedAt())
                .updatedAt(ban.getUpdatedAt())
                .build();
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
