package com.leagueos.modules.registration.api;

import com.leagueos.modules.registration.api.dto.LiftBanRequest;
import com.leagueos.modules.registration.api.dto.PlayerLeagueBanRequest;
import com.leagueos.modules.registration.api.dto.PlayerLeagueBanResponse;
import com.leagueos.modules.registration.service.PlayerLeagueBanService;
import com.leagueos.modules.tenant.service.TenantSettingsService;
import com.leagueos.shared.context.TenantContext;
import com.leagueos.shared.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/blacklist")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ROLE_LEAGUE_ADMIN')")
public class PlayerLeagueBanController {

    private final PlayerLeagueBanService banService;
    private final TenantSettingsService tenantSettingsService;

    @GetMapping
    public List<PlayerLeagueBanResponse> listBans(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestHeader(value = "X-Tenant-ID", required = false) UUID headerTenantId,
            @RequestParam(value = "status", defaultValue = "ALL") String status,
            @RequestParam(value = "q", required = false) String query) {
        UUID tenantId = resolveTenantId(userDetails, headerTenantId);
        TenantContext.setCurrentTenant(tenantId);
        try {
            assertFeatureEnabled();
            return banService.listBans(tenantId, status, query);
        } finally {
            TenantContext.clear();
        }
    }

    @PostMapping
    public ResponseEntity<PlayerLeagueBanResponse> createBan(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestHeader(value = "X-Tenant-ID", required = false) UUID headerTenantId,
            @RequestBody PlayerLeagueBanRequest request) {
        UUID tenantId = resolveTenantId(userDetails, headerTenantId);
        TenantContext.setCurrentTenant(tenantId);
        try {
            assertFeatureEnabled();
            UUID adminId = userDetails != null ? userDetails.getId() : null;
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(banService.createBan(tenantId, request, adminId));
        } finally {
            TenantContext.clear();
        }
    }

    @PutMapping("/{id}")
    public PlayerLeagueBanResponse updateBan(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestHeader(value = "X-Tenant-ID", required = false) UUID headerTenantId,
            @PathVariable UUID id,
            @RequestBody PlayerLeagueBanRequest request) {
        UUID tenantId = resolveTenantId(userDetails, headerTenantId);
        TenantContext.setCurrentTenant(tenantId);
        try {
            assertFeatureEnabled();
            return banService.updateBan(tenantId, id, request);
        } finally {
            TenantContext.clear();
        }
    }

    @PatchMapping("/{id}/lift")
    public PlayerLeagueBanResponse liftBan(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestHeader(value = "X-Tenant-ID", required = false) UUID headerTenantId,
            @PathVariable UUID id,
            @RequestBody(required = false) LiftBanRequest request) {
        UUID tenantId = resolveTenantId(userDetails, headerTenantId);
        TenantContext.setCurrentTenant(tenantId);
        try {
            assertFeatureEnabled();
            UUID adminId = userDetails != null ? userDetails.getId() : null;
            String reason = request != null ? request.getLiftedReason() : null;
            return banService.liftBan(tenantId, id, reason, adminId);
        } finally {
            TenantContext.clear();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBan(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestHeader(value = "X-Tenant-ID", required = false) UUID headerTenantId,
            @PathVariable UUID id) {
        UUID tenantId = resolveTenantId(userDetails, headerTenantId);
        TenantContext.setCurrentTenant(tenantId);
        try {
            assertFeatureEnabled();
            banService.deleteBan(tenantId, id);
            return ResponseEntity.noContent().build();
        } finally {
            TenantContext.clear();
        }
    }

    private UUID resolveTenantId(CustomUserDetails userDetails, UUID headerTenantId) {
        if (userDetails != null && userDetails.getTenantId() != null) {
            return UUID.fromString(userDetails.getTenantId());
        }
        if (headerTenantId != null) {
            return headerTenantId;
        }
        UUID ctx = TenantContext.getCurrentTenant();
        if (ctx == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tenant context not found.");
        }
        return ctx;
    }

    private void assertFeatureEnabled() {
        if (!tenantSettingsService.getCurrentSettings().isEnableLeagueBlacklist()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "La función de Lista Negra no está habilitada para esta liga.");
        }
    }
}
