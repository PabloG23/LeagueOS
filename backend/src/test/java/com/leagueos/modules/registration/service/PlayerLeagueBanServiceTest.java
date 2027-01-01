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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PlayerLeagueBanServiceTest {

    @Mock
    private PlayerLeagueBanRepository banRepository;
    @Mock
    private PlayerRepository playerRepository;
    @Mock
    private PersonRepository personRepository;
    @Mock
    private TenantSettingsService tenantSettingsService;

    @InjectMocks
    private PlayerLeagueBanService service;

    private UUID tenantId;
    private TenantSettings enabledSettings;

    @BeforeEach
    void setUp() {
        tenantId = UUID.randomUUID();
        enabledSettings = new TenantSettings();
        enabledSettings.setEnableLeagueBlacklist(true);
    }

    private PlayerLeagueBan buildBan(String fullName, BanType type, LocalDate startsAt, LocalDate endsAt, BanStatus status) {
        PlayerLeagueBan ban = new PlayerLeagueBan();
        ban.setId(UUID.randomUUID());
        ban.setTenantId(tenantId);
        ban.setFullName(fullName);
        ban.setNormalizedName(NameNormalizationUtils.normalize(fullName));
        ban.setBanType(type);
        ban.setStartsAt(startsAt);
        ban.setEndsAt(endsAt);
        ban.setStatus(status);
        return ban;
    }

    @Test
    void listBans_filtersByStatusAndSearchQuery() {
        LocalDate today = LocalDate.now();
        PlayerLeagueBan activeTemp = buildBan("Juan Carlos García", BanType.TEMPORARY, today.minusDays(10), today.plusYears(1), BanStatus.ACTIVE);
        activeTemp.setTeamNameSnapshot("San Salvador");
        PlayerLeagueBan permanent = buildBan("Raúl Ayala", BanType.PERMANENT, today.minusMonths(2), null, BanStatus.ACTIVE);
        permanent.setReason("Por agredir al árbitro");
        PlayerLeagueBan expired = buildBan("Pedro Viejo", BanType.TEMPORARY, today.minusYears(2), today.minusDays(1), BanStatus.ACTIVE);
        PlayerLeagueBan lifted = buildBan("Carlos Indultado", BanType.TEMPORARY, today.minusMonths(3), today.plusYears(1), BanStatus.LIFTED);

        when(banRepository.findByTenantIdOrderByStartsAtDescCreatedAtDesc(tenantId))
                .thenReturn(List.of(activeTemp, permanent, expired, lifted));

        assertEquals(4, service.listBans(tenantId, "ALL", null).size());
        assertEquals(2, service.listBans(tenantId, "ACTIVE", "").size());
        assertEquals(1, service.listBans(tenantId, "PERMANENT", null).size());
        assertEquals(1, service.listBans(tenantId, "EXPIRED", null).size());
        assertEquals(1, service.listBans(tenantId, "LIFTED", null).size());
        assertEquals(1, service.listBans(tenantId, "ALL", "salvador").size());
        assertEquals(1, service.listBans(tenantId, "ALL", "arbitro").size());
    }

    @Test
    void assertNotBanned_doesNothingWhenFeatureFlagDisabledOrNullTenant() {
        assertDoesNotThrow(() -> service.assertNotBanned(null, null, null, null, "Juan", "Pérez"));

        TenantSettings disabled = new TenantSettings();
        disabled.setEnableLeagueBlacklist(false);
        when(tenantSettingsService.getCurrentSettings()).thenReturn(disabled);

        assertDoesNotThrow(() -> service.assertNotBanned(tenantId, null, null, null, "Juan", "Pérez"));
        verifyNoInteractions(banRepository);
    }

    @Test
    void assertNotBanned_throwsOnPlayerIdAndPersonIdMatches() {
        when(tenantSettingsService.getCurrentSettings()).thenReturn(enabledSettings);
        UUID playerId = UUID.randomUUID();
        UUID personId = UUID.randomUUID();
        PlayerLeagueBan ban = buildBan("Omar Almazán", BanType.INDEFINITE, LocalDate.now().minusDays(5), null, BanStatus.ACTIVE);

        when(banRepository.findActiveByTenantIdAndPlayerId(eq(tenantId), eq(playerId), any(LocalDate.class)))
                .thenReturn(List.of(ban));

        BusinessRuleException exPlayer = assertThrows(
                BusinessRuleException.class,
                () -> service.assertNotBanned(tenantId, playerId, null, null, "Omar", "Almazán")
        );
        assertTrue(exPlayer.getMessage().contains("suspensión indefinida"));

        when(banRepository.findActiveByTenantIdAndPlayerId(eq(tenantId), eq(playerId), any(LocalDate.class)))
                .thenReturn(List.of());
        when(banRepository.findActiveByTenantIdAndPersonId(eq(tenantId), eq(personId), any(LocalDate.class)))
                .thenReturn(List.of(ban));

        assertThrows(
                BusinessRuleException.class,
                () -> service.assertNotBanned(tenantId, playerId, personId, null, "Omar", "Almazán")
        );
    }

    @Test
    void assertNotBanned_throwsOnNormalizedNameMatchWithoutCurp() {
        when(tenantSettingsService.getCurrentSettings()).thenReturn(enabledSettings);
        PlayerLeagueBan ban = buildBan("Juan Carlos García", BanType.TEMPORARY, LocalDate.now().minusMonths(1), LocalDate.now().plusYears(1), BanStatus.ACTIVE);
        ban.setTeamNameSnapshot("Atlas");

        when(banRepository.findActiveByTenantIdAndNormalizedName(eq(tenantId), eq("juan carlos garcia"), any(LocalDate.class)))
                .thenReturn(List.of(ban));

        BusinessRuleException ex = assertThrows(
                BusinessRuleException.class,
                () -> service.assertNotBanned(tenantId, null, null, null, "JUAN  CARLOS", "GARCÍA")
        );
        assertTrue(ex.getMessage().contains("lista negra"));
        assertTrue(ex.getMessage().contains("contacta a la administración"));
    }

    @Test
    void assertNotBanned_throwsOnCurpMatchEvenWithDifferentName() {
        when(tenantSettingsService.getCurrentSettings()).thenReturn(enabledSettings);
        PlayerLeagueBan ban = buildBan("Raúl Ayala", BanType.PERMANENT, LocalDate.now().minusMonths(2), null, BanStatus.ACTIVE);

        when(banRepository.findActiveByTenantIdAndCurp(eq(tenantId), eq("AYAR900101HDFRRN01"), any(LocalDate.class)))
                .thenReturn(List.of(ban));

        BusinessRuleException ex = assertThrows(
                BusinessRuleException.class,
                () -> service.assertNotBanned(tenantId, null, null, "ayar900101hdfrrn01", "R", "Ayala")
        );
        assertTrue(ex.getMessage().contains("veto de por vida"));
    }

    @Test
    void assertNotBanned_allowsUnmatchedPlayer() {
        when(tenantSettingsService.getCurrentSettings()).thenReturn(enabledSettings);
        when(banRepository.findActiveByTenantIdAndNormalizedName(eq(tenantId), eq("nuevo jugador"), any(LocalDate.class)))
                .thenReturn(List.of());

        assertDoesNotThrow(() -> service.assertNotBanned(tenantId, null, null, null, "Nuevo", "Jugador"));
    }

    @Test
    void loadActiveBanIndex_andAssertNotBannedWithIndex_workInBatch() {
        assertTrue(service.loadActiveBanIndex(null).isEmpty());

        TenantSettings disabled = new TenantSettings();
        disabled.setEnableLeagueBlacklist(false);
        when(tenantSettingsService.getCurrentSettings()).thenReturn(disabled);
        assertTrue(service.loadActiveBanIndex(tenantId).isEmpty());

        when(tenantSettingsService.getCurrentSettings()).thenReturn(enabledSettings);
        when(banRepository.findAllActiveByTenantId(eq(tenantId), any(LocalDate.class))).thenReturn(List.of());
        assertTrue(service.loadActiveBanIndex(tenantId).isEmpty());

        PlayerLeagueBan ban = buildBan("Edgar Romero", BanType.TEMPORARY, LocalDate.now().minusDays(1), null, BanStatus.ACTIVE);
        ban.setCurp("ROME900101HDFRRN01");
        when(banRepository.findAllActiveByTenantId(eq(tenantId), any(LocalDate.class))).thenReturn(List.of(ban));

        PlayerLeagueBanService.ActiveBanIndex index = service.loadActiveBanIndex(tenantId);
        assertFalse(index.isEmpty());
        assertThrows(BusinessRuleException.class, () -> service.assertNotBannedWithIndex(index, "rome900101hdfrrn01", "Otro", "Nombre"));
        assertThrows(BusinessRuleException.class, () -> service.assertNotBannedWithIndex(index, null, "EDGAR", "ROMERO"));
        assertDoesNotThrow(() -> service.assertNotBannedWithIndex(index, null, "Jugador", "Limpio"));
        assertDoesNotThrow(() -> service.assertNotBannedWithIndex(PlayerLeagueBanService.ActiveBanIndex.EMPTY, null, "Edgar", "Romero"));
    }

    @Test
    void createAndUpdateBan_handlesTemporaryPermanentLinksAndValidation() {
        PlayerLeagueBanRequest req = new PlayerLeagueBanRequest();
        req.setFullName("Ángel  Rosano Castillo");
        req.setTeamNameSnapshot("Moctezuma");
        req.setCurp("roca900101hdfrrn01");
        req.setSourceMatchday("Fecha 5");
        req.setBanType(BanType.TEMPORARY);
        req.setDurationYears(3);
        req.setStartsAt(LocalDate.of(2026, 5, 28));

        when(banRepository.save(any(PlayerLeagueBan.class))).thenAnswer(inv -> inv.getArgument(0));

        PlayerLeagueBanResponse created = service.createBan(tenantId, req, UUID.randomUUID());
        assertEquals(LocalDate.of(2029, 5, 28), created.getEndsAt());
        assertEquals("ROCA900101HDFRRN01", created.getCurp());
        assertTrue(created.isCurrentlyEnforced());

        // Missing duration/endsAt for temporary
        PlayerLeagueBanRequest invalidTemp = new PlayerLeagueBanRequest();
        invalidTemp.setFullName("Test");
        invalidTemp.setBanType(BanType.TEMPORARY);
        assertThrows(BusinessRuleException.class, () -> service.createBan(tenantId, invalidTemp, null));

        // End date before start date
        PlayerLeagueBanRequest invalidDates = new PlayerLeagueBanRequest();
        invalidDates.setFullName("Test");
        invalidDates.setBanType(BanType.TEMPORARY);
        invalidDates.setStartsAt(LocalDate.of(2026, 6, 1));
        invalidDates.setEndsAt(LocalDate.of(2026, 5, 1));
        assertThrows(BusinessRuleException.class, () -> service.createBan(tenantId, invalidDates, null));

        // Missing name without linked player/person
        PlayerLeagueBanRequest noName = new PlayerLeagueBanRequest();
        noName.setBanType(BanType.PERMANENT);
        assertThrows(BusinessRuleException.class, () -> service.createBan(tenantId, noName, null));

        // Update linked to player & person
        UUID banId = UUID.randomUUID();
        UUID playerId = UUID.randomUUID();
        UUID personId = UUID.randomUUID();
        Person person = new Person();
        person.setId(personId);
        person.setFirstName("Oliver");
        person.setLastName("Solano");
        Player player = new Player();
        player.setId(playerId);
        player.setPerson(person);
        PlayerLeagueBan existing = buildBan("Old", BanType.PERMANENT, LocalDate.now(), null, BanStatus.ACTIVE);
        existing.setId(banId);

        when(banRepository.findByIdAndTenantId(banId, tenantId)).thenReturn(Optional.of(existing));
        when(playerRepository.findById(playerId)).thenReturn(Optional.of(player));
        when(personRepository.findById(personId)).thenReturn(Optional.of(person));

        PlayerLeagueBanRequest linkReq = new PlayerLeagueBanRequest();
        linkReq.setPlayerId(playerId);
        linkReq.setPersonId(personId);
        linkReq.setBanType(BanType.PERMANENT);

        PlayerLeagueBanResponse updated = service.updateBan(tenantId, banId, linkReq);
        assertEquals("Oliver Solano", updated.getFullName());
        assertEquals(playerId, updated.getPlayerId());
        assertEquals(personId, updated.getPersonId());
    }

    @Test
    void liftAndDeleteBan_andNotFoundErrors() {
        UUID banId = UUID.randomUUID();
        PlayerLeagueBan ban = buildBan("Julio Taguilan", BanType.TEMPORARY, LocalDate.now().minusMonths(1), LocalDate.now().plusYears(1), BanStatus.ACTIVE);
        ban.setId(banId);

        when(banRepository.findByIdAndTenantId(banId, tenantId)).thenReturn(Optional.of(ban));
        when(banRepository.save(any(PlayerLeagueBan.class))).thenAnswer(inv -> inv.getArgument(0));

        PlayerLeagueBanResponse lifted = service.liftBan(tenantId, banId, "Acuerdo de asamblea", UUID.randomUUID());
        assertEquals(BanStatus.LIFTED, lifted.getStatus());
        assertEquals("Acuerdo de asamblea", lifted.getLiftedReason());
        assertNotNull(lifted.getLiftedAt());
        assertFalse(lifted.isCurrentlyEnforced());

        service.deleteBan(tenantId, banId);
        verify(banRepository).delete(ban);

        UUID missingId = UUID.randomUUID();
        when(banRepository.findByIdAndTenantId(missingId, tenantId)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> service.updateBan(tenantId, missingId, new PlayerLeagueBanRequest()));
        assertThrows(ResourceNotFoundException.class, () -> service.liftBan(tenantId, missingId, "x", null));
        assertThrows(ResourceNotFoundException.class, () -> service.deleteBan(tenantId, missingId));
    }
}
