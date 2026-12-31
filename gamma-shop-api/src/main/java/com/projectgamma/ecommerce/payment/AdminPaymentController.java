package com.projectgamma.ecommerce.payment;

import com.projectgamma.ecommerce.audit.AuditService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Back office payment tools: reconcilePaymentRecords().
 */
@RestController
@RequestMapping("/api/admin/payments")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminPaymentController {

    private final PaymentService paymentService;
    private final AuditService auditService;

    @GetMapping("/reconcile")
    public Map<String, Object> reconcile() {
        Map<String, Object> result = paymentService.reconcilePaymentRecords();
        auditService.track("RECONCILE_PAYMENTS", "Consistent: " + result.get("consistent"));
        return result;
    }
}
