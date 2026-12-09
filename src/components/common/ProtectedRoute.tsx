import React from 'react';
import { useApp } from '../../store/AppContext';
import { LoginPanelKey, UserRole } from '../../types';
import { ShieldAlert, ArrowRight, Lock } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  portalName?: string;
}

const ROLE_TO_PANEL: Record<UserRole, LoginPanelKey> = {
  customer: 'customer',
  vle: 'vle_rural',
  cafe_operator: 'cafe_operator',
  franchise: 'franchise',
  distributor: 'distributor',
  affiliate: 'affiliate',
  executive: 'employee',
  partner: 'partner',
  admin: 'admin',
  advocate: 'advocate',
  instructor: 'instructor',
  student: 'student',
  technician: 'technician',
  finance: 'finance',
  employee: 'employee',
};

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  children, 
  allowedRoles = ['admin'], 
  portalName = 'Restricted Operations Portal' 
}) => {
  const { currentRole, authenticatedUser, isAuthenticated, setRequestedAuthPanel, setIsAuthModalOpen } = useApp();

  const effectiveRole = authenticatedUser?.role || currentRole;
  const isSuperAdmin = isAuthenticated && effectiveRole === 'admin';
  const hasAccess = isAuthenticated && (isSuperAdmin || allowedRoles.includes(effectiveRole));

  if (!hasAccess) {
    const targetPanel = ROLE_TO_PANEL[allowedRoles[0] || 'customer'] || 'customer';
    return (
      <div style={{
        minHeight: '75vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1.5rem',
        background: 'var(--adcs-background)'
      }}>
        <div className="glass-3d-shell" style={{
          width: '100%',
          maxWidth: '560px',
          padding: '2.25rem',
          color: '#FFFFFF',
          textAlign: 'center'
        }}>
          <div style={{
            width: '62px',
            height: '62px',
            borderRadius: '16px',
            background: 'rgba(239, 68, 68, 0.18)',
            border: '1.5px solid rgba(252, 165, 165, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.15rem',
            color: '#FCA5A5'
          }}>
            <ShieldAlert size={30} />
          </div>

          <span className="badge badge-gold" style={{ marginBottom: '0.65rem' }}>
            {!isAuthenticated ? 'LOGIN REQUIRED • AUTHENTICATED ACCESS ONLY' : 'STRICT PANEL ISOLATION • ROLE VERIFICATION'}
          </span>

          <h2 style={{ fontSize: '1.38rem', fontWeight: 900, color: '#FFFFFF', marginBottom: '0.5rem' }}>
            {portalName}
          </h2>

          <p style={{ fontSize: '0.88rem', color: '#CBD5E1', lineHeight: 1.6, marginBottom: '1.35rem' }}>
            {!isAuthenticated ? (
              <>
                This workspace contains protected operations (PC terminals, customer records, and financial controls) and is visible <strong style={{ color: '#F3D477' }}>only after verified Login</strong>.
              </>
            ) : (
              <>
                Your signed-in session (<strong style={{ color: '#F3D477', textTransform: 'uppercase' }}>{authenticatedUser?.designation || effectiveRole}</strong>) is strictly isolated. Only verified credentials for <strong>{allowedRoles.join(', ').toUpperCase()}</strong> may access this portal.
              </>
            )}
          </p>

          <div className="glass-3d-panel" style={{
            padding: '0.95rem',
            textAlign: 'left',
            marginBottom: '1.35rem',
            fontSize: '0.8rem',
            color: '#E2E8F0'
          }}>
            <div style={{ fontWeight: 800, color: '#F3D477', marginBottom: '0.3rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Lock size={14} />
              <span>ADCS Zero-Trust Security Enforcement:</span>
            </div>
            <div>• Protected workspaces & PC consoles stay hidden until login</div>
            <div>• Cross-role logins are strictly blocked & audit-logged</div>
            <div>• All paid services enforce mandatory Payment-Before-Processing</div>
          </div>

          <button
            type="button"
            onClick={() => {
              setRequestedAuthPanel(targetPanel);
              setIsAuthModalOpen(true);
            }}
            className="glass-3d-btn-gold"
            style={{ width: '100%', justifyContent: 'center' }}
          >
            <Lock size={16} />
            <span>Sign In to {portalName}</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
