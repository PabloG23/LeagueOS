package com.leagueos.modules.registration.api;

import com.leagueos.modules.registration.api.dto.LiftBanRequest;
import com.leagueos.modules.registration.api.dto.PlayerLeagueBanRequest;
import com.leagueos.modules.registration.api.dto.PlayerLeagueBanResponse;
import com.leagueos.modules.registration.domain.BanStatus;
import com.leagueos.modules.registration.domain.BanType;
import com.leagueos.modules.registration.service.PlayerLeagueBanService;
import com.leagueos.modules.tenant.domain.TenantSettings;
import com.leagueos.modules.tenant.service.TenantSettingsService;
import com.leagueos.shared.security.CustomUserDetails;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PlayerLeagueBanControllerTest {

    @Mock
    private PlayerLeagueBanService banService;
    @Mock
    private TenantSettingsService tenantSettingsService;

    @InjectMocks
    private PlayerLeagueBanController controller;

    private UUID tenantId;
    private UUID adminId;
    private CustomUserDetails adminUser;
    private TenantSettings enabledSettings;

    @BeforeEach
    void setUp() {
        tenantId = UUID.randomUUID();
        adminId = UUID.randomUUID();
        adminUser = new CustomUserDetails(
                "admin", "pw",
                List.of(new SimpleGrantedAuthority("ROLE_LEAGUE_ADMIN")),
                adminId, tenantId.toString(), null
        );
        enabledSettings = new TenantSettings();
        enabledSettings.setEnableLeagueBlacklist(true);
    }

    @Test
    void crudEndpoints_succeedWhenFeatureEnabled() {
        when(tenantSettingsService.getCurrentSettings()).thenReturn(enabledSettings);
        UUID banId = UUID.randomUUID();
        PlayerLeagueBanResponse sample = PlayerLeagueBanResponse.builder()
                .id(banId)
                .fullName("Julio Taguilan")
                .banType(BanType.TEMPORARY)
                .startsAt(LocalDate.of(2026, 4, 14))
                .status(BanStatus.ACTIVE)
                .build();

        when(banService.listBans(tenantId, "ALL", null)).thenReturn(List.of(sample));
        assertEquals(1, controller.listBans(adminUser, null, "ALL", null).size());

        PlayerLeagueBanRequest req = new PlayerLeagueBanRequest();
        req.setFullName("Julio Taguilan");
        when(banService.createBan(tenantId, req, adminId)).thenReturn(sample);
        ResponseEntity<PlayerLeagueBanResponse> created = controller.createBan(adminUser, null, req);
        assertEquals(HttpStatus.CREATED, created.getStatusCode());

        when(banService.updateBan(tenantId, banId, req)).thenReturn(sample);
        assertEquals("Julio Taguilan", controller.updateBan(adminUser, null, banId, req).getFullName());

        LiftBanRequest liftReq = new LiftBanRequest();
        liftReq.setLiftedReason("Cumplió sanción");
        when(banService.liftBan(tenantId, banId, "Cumplió sanción", adminId)).thenReturn(sample);
        assertNotNull(controller.liftBan(adminUser, null, banId, liftReq));

        ResponseEntity<Void> deleted = controller.deleteBan(adminUser, null, banId);
        assertEquals(HttpStatus.NO_CONTENT, deleted.getStatusCode());
        verify(banService).deleteBan(tenantId, banId);
    }

    @Test
    void endpoints_throwForbiddenWhenFeatureDisabled() {
        TenantSettings disabled = new TenantSettings();
        disabled.setEnableLeagueBlacklist(false);
        when(tenantSettingsService.getCurrentSettings()).thenReturn(disabled);

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> controller.listBans(null, tenantId, "ALL", null)
        );
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
    }

    @Test
    void endpoints_throwBadRequestWhenNoTenantResolved() {
        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> controller.listBans(null, null, "ALL", null)
        );
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }
}
