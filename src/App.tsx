import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, FolderTree, Layers, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { LoginPage } from "@/components/auth/LoginPage";
import { ModuleSelectionPage } from "@/components/auth/ModuleSelectionPage";
import { DashboardPage } from "@/modules/e-office/pages/DashboardPage";
import { DeskQueuePage, type DeskQueueMode } from "@/modules/e-office/pages/my-desk/DeskQueuePage";
import { RegisterDakPage } from "@/modules/e-office/pages/dak/RegisterDakPage";
import { DakListPage, type DakListMode } from "@/modules/e-office/pages/dak/DakListPage";
import { DakDetailPage } from "@/modules/e-office/pages/dak/DakDetailPage";
import { CreateNothiPage } from "@/modules/e-office/pages/nothi/CreateNothiPage";
import { NothiListPage, type NothiListMode } from "@/modules/e-office/pages/nothi/NothiListPage";
import { GuardFilePage } from "@/modules/e-office/pages/nothi/GuardFilePage";
import { NothiDetailPage } from "@/modules/e-office/pages/nothi/NothiDetailPage";
import { NotingQueuePage } from "@/modules/e-office/pages/noting/NotingQueuePage";
import { ApprovedDecisionsPage } from "@/modules/e-office/pages/noting/ApprovedDecisionsPage";
import { UoNotesPage } from "@/modules/e-office/pages/noting/UoNotesPage";
import { PotroListPage, type PotroListMode } from "@/modules/e-office/pages/potro/PotroListPage";
import { PotroEditorPage } from "@/modules/e-office/pages/potro/PotroEditorPage";
import { DispatchRegisterPage } from "@/modules/e-office/pages/potro/DispatchRegisterPage";
import { PotroTemplatesPage } from "@/modules/e-office/pages/potro/PotroTemplatesPage";
import { OrdersCircularsPage } from "@/modules/e-office/pages/orders/OrdersCircularsPage";
import { MeetingsListPage, type MeetingsMode } from "@/modules/e-office/pages/meetings/MeetingsListPage";
import { ActionPointsPage } from "@/modules/e-office/pages/meetings/ActionPointsPage";
import { DocumentLibraryPage, type LibrarySectionMode } from "@/modules/e-office/pages/library/DocumentLibraryPage";
import { ArchivePage, type ArchiveMode } from "@/modules/e-office/pages/archive/ArchivePage";
import { ReportAnalyticsPage, type ReportMode } from "@/modules/e-office/pages/reports/ReportAnalyticsPage";
import { SettingsPage, type SettingsMode } from "@/modules/e-office/pages/settings/SettingsPage";
import type { PotroType } from "@/modules/e-office/types/eOfficeTypes";
import { PublicDakTrackPage } from "@/modules/e-office/pages/PublicDakTrackPage";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { useCspDb } from "@/modules/citizen-services/hooks/useCspDb";
import { useLandDb } from "@/modules/land-property/hooks/useLandDb";
import { useGrievanceDb } from "@/modules/grievance-support/hooks/useGrievanceDb";
import { computeSlaStatus } from "@/modules/grievance-support/services/slaEngine";
import { LandDashboardPage } from "@/modules/land-property/pages/LandDashboardPage";
import { MyDeskQueuePage, type LandDeskMode } from "@/modules/land-property/pages/MyDeskQueuePage";
import { LandRegisterPage, type LandRegisterMode } from "@/modules/land-property/pages/LandRegisterPage";
import { LandProfilePage } from "@/modules/land-property/pages/LandProfilePage";
import { LandDocumentsPage, type LandDocMode } from "@/modules/land-property/pages/LandDocumentsPage";
import { LandMutationPage, type LandMutationMode } from "@/modules/land-property/pages/LandMutationPage";
import { LandCorrespondencePage, type LandCorrMode } from "@/modules/land-property/pages/LandCorrespondencePage";
import { LandLeasePage, type LandLeaseMode } from "@/modules/land-property/pages/LandLeasePage";
import { LandLegalPage, type LandLegalMode } from "@/modules/land-property/pages/LandLegalPage";
import { LandAcquisitionPage, type LandAcqMode } from "@/modules/land-property/pages/LandAcquisitionPage";
import { LandTaxPage, type LandTaxMode } from "@/modules/land-property/pages/LandTaxPage";
import { LandSurveyPage, type LandSurveyMode } from "@/modules/land-property/pages/LandSurveyPage";
import { LandReportsPage, type LandReportMode } from "@/modules/land-property/pages/LandReportsPage";
import { LandSettingsPage, type LandSettingsMode } from "@/modules/land-property/pages/LandSettingsPage";
import { LandPortalPage } from "@/modules/land-property/pages/LandPortalPage";
import { ProcurementDashboardPage } from "@/modules/procurement-asset/pages/ProcurementDashboardPage";
import { ProcMyDeskPage } from "@/modules/procurement-asset/pages/ProcMyDeskPage";
import { ProcPlanningPage } from "@/modules/procurement-asset/pages/ProcPlanningPage";
import { PackageProfilePage } from "@/modules/procurement-asset/pages/PackageProfilePage";
import { ProcTenderingPage } from "@/modules/procurement-asset/pages/ProcTenderingPage";
import { ProcContractsPage } from "@/modules/procurement-asset/pages/ProcContractsPage";
import { ProcStorePage } from "@/modules/procurement-asset/pages/ProcStorePage";
import { ProcAssetsPage } from "@/modules/procurement-asset/pages/ProcAssetsPage";
import { ProcFleetPage } from "@/modules/procurement-asset/pages/ProcFleetPage";
import { ProcDisposalPage } from "@/modules/procurement-asset/pages/ProcDisposalPage";
import { ProcVendorsPage } from "@/modules/procurement-asset/pages/ProcVendorsPage";
import { ProcReportsPage } from "@/modules/procurement-asset/pages/ProcReportsPage";
import { ProcSettingsPage } from "@/modules/procurement-asset/pages/ProcSettingsPage";
import { VendorPortalPage } from "@/modules/procurement-asset/pages/VendorPortalPage";
import { MisExecutivePage } from "@/modules/mis-analytics/pages/MisExecutivePage";
import { MisMyDeskPage } from "@/modules/mis-analytics/pages/MisMyDeskPage";
import { MisPerformancePage } from "@/modules/mis-analytics/pages/MisPerformancePage";
import { MisDomainOpsPage } from "@/modules/mis-analytics/pages/MisDomainOpsPage";
import { MisDomainFinancePage } from "@/modules/mis-analytics/pages/MisDomainFinancePage";
import { MisGisPage } from "@/modules/mis-analytics/pages/MisGisPage";
import { MisReportsPage } from "@/modules/mis-analytics/pages/MisReportsPage";
import { MisGovernancePage } from "@/modules/mis-analytics/pages/MisGovernancePage";
import { MisSettingsPage } from "@/modules/mis-analytics/pages/MisSettingsPage";
import { MisPublicPortalPage } from "@/modules/mis-analytics/pages/MisPublicPortalPage";
import { GrievanceDashboardPage } from "@/modules/grievance-support/pages/GrievanceDashboardPage";
import { GrievanceMyDeskPage, type MyDeskSection } from "@/modules/grievance-support/pages/GrievanceMyDeskPage";
import { GrievanceRegisterPage, type RegisterSection } from "@/modules/grievance-support/pages/GrievanceRegisterPage";
import { GrievanceIntakePage, type IntakeSection } from "@/modules/grievance-support/pages/GrievanceIntakePage";
import { GrievanceTriagePage, type TriageSection } from "@/modules/grievance-support/pages/GrievanceTriagePage";
import { GrievanceInvestigationPage, type InvestigationSection } from "@/modules/grievance-support/pages/GrievanceInvestigationPage";
import { GrievanceCorrespondencePage, type CorrespondenceSection } from "@/modules/grievance-support/pages/GrievanceCorrespondencePage";
import { GrievanceResolutionPage, type ResolutionSection } from "@/modules/grievance-support/pages/GrievanceResolutionPage";
import { GrievanceAppealPage, type AppealSection } from "@/modules/grievance-support/pages/GrievanceAppealPage";
import { GrievanceSupportPage, type SupportSection } from "@/modules/grievance-support/pages/GrievanceSupportPage";
import { GrievanceSensitivePage, type SensitiveSection } from "@/modules/grievance-support/pages/GrievanceSensitivePage";
import { GrievanceReportsPage, type ReportSection } from "@/modules/grievance-support/pages/GrievanceReportsPage";
import { GrievanceSettingsPage, type SettingsSection } from "@/modules/grievance-support/pages/GrievanceSettingsPage";
import { GrievanceCitizenPortalPage, type CitizenGrievanceTab } from "@/modules/grievance-support/pages/GrievanceCitizenPortalPage";
import { useHrmisDb } from "@/modules/hrmis-payroll/hooks/useHrmisDb";
import { HrmisDashboardPage } from "@/modules/hrmis-payroll/pages/HrmisDashboardPage";
import { HrmisMyDeskPage, type HrmisDeskSection } from "@/modules/hrmis-payroll/pages/HrmisMyDeskPage";
import { HrmisOrganogramPage, type OrganogramSection } from "@/modules/hrmis-payroll/pages/HrmisOrganogramPage";
import { HrmisEmployeeRegisterPage, type EmployeeRegisterSection } from "@/modules/hrmis-payroll/pages/HrmisEmployeeRegisterPage";
import { HrmisEmployeeFormPage } from "@/modules/hrmis-payroll/pages/HrmisEmployeeFormPage";
import { HrmisEmployeeProfilePage } from "@/modules/hrmis-payroll/pages/HrmisEmployeeProfilePage";
import { HrmisRecruitmentPage, type RecruitmentSection } from "@/modules/hrmis-payroll/pages/HrmisRecruitmentPage";
import { HrmisPostingPage, type PostingSection } from "@/modules/hrmis-payroll/pages/HrmisPostingPage";
import { HrmisLeaveAttendancePage, type AttendanceSection } from "@/modules/hrmis-payroll/pages/HrmisLeaveAttendancePage";
import { HrmisAcrCompliancePage, type AcrSection } from "@/modules/hrmis-payroll/pages/HrmisAcrCompliancePage";
import { HrmisPromotionPage, type PromotionSection } from "@/modules/hrmis-payroll/pages/HrmisPromotionPage";
import { HrmisPayrollPage, type PayrollSection } from "@/modules/hrmis-payroll/pages/HrmisPayrollPage";
import { HrmisRetirementPage, type RetirementSection } from "@/modules/hrmis-payroll/pages/HrmisRetirementPage";
import { HrmisDisciplinaryPage, type DisciplinarySection } from "@/modules/hrmis-payroll/pages/HrmisDisciplinaryPage";
import { HrmisReportsPage, type ReportsSection } from "@/modules/hrmis-payroll/pages/HrmisReportsPage";
import { HrmisSettingsPage, type SettingsSection as HrmisSettingsSection } from "@/modules/hrmis-payroll/pages/HrmisSettingsPage";
import { HrmisEssPortalPage, type EssRoute } from "@/modules/hrmis-payroll/pages/HrmisEssPortalPage";
import { OfficerDashboardPage } from "@/modules/citizen-services/pages/officer/OfficerDashboardPage";
import {
  ApplicationsListPage,
  type CspQueueMode,
} from "@/modules/citizen-services/pages/officer/ApplicationsListPage";
import {
  ServiceCataloguePage,
  type CspCatalogueMode,
} from "@/modules/citizen-services/pages/officer/ServiceCataloguePage";
import {
  AssistedCounterPage,
  type CspCounterMode,
} from "@/modules/citizen-services/pages/officer/AssistedCounterPage";
import {
  CertificatesPage,
  type CspCertMode,
} from "@/modules/citizen-services/pages/officer/CertificatesPage";
import {
  PaymentsPage,
  type CspPaymentMode,
} from "@/modules/citizen-services/pages/officer/PaymentsPage";
import {
  CommunicationPage,
  type CspCommMode,
} from "@/modules/citizen-services/pages/officer/CommunicationPage";
import {
  CspReportsPage,
  type CspReportMode,
} from "@/modules/citizen-services/pages/officer/CspReportsPage";
import {
  CspSettingsPage,
  type CspSettingsMode,
} from "@/modules/citizen-services/pages/officer/CspSettingsPage";
import { PublicCitizenPortal } from "@/modules/citizen-services/pages/citizen/PublicCitizenPortal";
import { getFlattenedMenuItems } from "@/config/menu/menuRegistry";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

type AuthStage = "login" | "modules" | "workspace" | "dak-track";

export function App() {
  const { activeRole, language } = useAppStore();
  const { badgeCounts } = useEOfficeDb();
  const { badgeCounts: cspBadgeCounts } = useCspDb();
  const { badgeCounts: landBadgeCounts } = useLandDb();
  const grsDb = useGrievanceDb();
  const hrmisDb = useHrmisDb();
  const hrmisBadgeCounts = useMemo(() => {
    const hrmisInbox =
      hrmisDb.leaveApps.filter((l) => l.status === "PENDING").length +
      hrmisDb.gpfAdvances.filter((g) => g.status === "PENDING").length;
    const hrmisApprovals =
      hrmisDb.postingOrders.filter((p) => p.status === "PENDING_APPROVAL").length +
      hrmisDb.payBills.filter((b) => b.status === "VERIFIED").length;
    const hrmisPrlDue = hrmisDb.employees.filter((e) => {
      if (!e.retirementDate) return false;
      const diffDays = (new Date(e.retirementDate).getTime() - Date.now()) / 86400_000;
      return diffDays >= 0 && diffDays <= 365;
    }).length;
    return { hrmisInbox, hrmisApprovals, hrmisPrlDue };
  }, [hrmisDb.leaveApps, hrmisDb.gpfAdvances, hrmisDb.postingOrders, hrmisDb.payBills, hrmisDb.employees]);
  const grsBadgeCounts = useMemo(() => {
    const active = grsDb.complaints.filter(
      (c) => !["CLOSED", "REJECTED_NON_MAINTAINABLE", "MERGED_DUPLICATE"].includes(c.status),
    );
    const grsAssigned = active.filter((c) => Boolean(c.assignedOfficerId)).length;
    const grsApprovals = grsDb.resolutions.filter((r) => r.status === "IN_APPROVAL").length;
    const grsOverdue = active.filter((c) => {
      const h = computeSlaStatus(c, grsDb.holidays).health;
      return h === "OVERDUE" || h === "DUE_SOON";
    }).length;
    const grsPortalNew = grsDb.complaints.filter(
      (c) => (c.channel === "CITIZEN_PORTAL" || c.channel === "ANONYMOUS_PORTAL") && c.status === "SUBMITTED",
    ).length;
    const grsUnassigned = active.filter((c) => !c.assignedOfficerId).length;
    return {
      grsDesk: grsAssigned + grsApprovals + grsOverdue,
      grsAssigned,
      grsApprovals,
      grsOverdue,
      grsPortalNew,
      grsUnassigned,
    };
  }, [grsDb.complaints, grsDb.resolutions, grsDb.holidays]);
  const profile = DEMO_ROLE_PROFILES[activeRole];

  const [stage, setStage] = useState<AuthStage>(() => {
    if (typeof window !== "undefined") {
      const path = window.location.pathname;
      const saved = sessionStorage.getItem("gov360_stage");
      const isModulePath =
        path.startsWith("/e-office") ||
        path.startsWith("/citizen-services") ||
        path.startsWith("/land-property") ||
        path.startsWith("/grievance") ||
        path.startsWith("/hrmis") ||
        path.startsWith("/mis") ||
        path.startsWith("/procurement");
      if (saved === "modules" || saved === "workspace") {
        // Reloading at root "/" (no path) always shows Module Selection page
        if (!isModulePath && (path === "/" || path === "" || path === "/modules")) {
          return "modules";
        }
        return saved;
      }
    }
    return "login";
  });

  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (typeof window !== "undefined") {
      if (
        window.location.pathname.startsWith("/e-office") ||
        window.location.pathname.startsWith("/citizen-services") ||
        window.location.pathname.startsWith("/land-property") ||
        window.location.pathname.startsWith("/grievance") ||
        window.location.pathname.startsWith("/hrmis") ||
        window.location.pathname.startsWith("/mis") ||
        window.location.pathname.startsWith("/procurement") ||
        window.location.pathname.startsWith("/public/mis") ||
        window.location.pathname.startsWith("/portal")
      ) {
        return window.location.pathname;
      }
    }
    return "/e-office/dashboard";
  });

  useEffect(() => {
    sessionStorage.setItem("gov360_stage", stage);
  }, [stage]);

  useEffect(() => {
    const onPopState = () => {
      const p = window.location.pathname || "/";
      if (p === "/" || p === "/modules") {
        setStage((s) => (s === "login" ? "login" : "modules"));
      } else if (
        p.startsWith("/e-office") ||
        p.startsWith("/citizen-services") ||
        p.startsWith("/land-property") ||
        p.startsWith("/grievance") ||
        p.startsWith("/hrmis") ||
        p.startsWith("/mis") ||
        p.startsWith("/procurement")
      ) {
        setStage("workspace");
      }
      setCurrentPath(p === "/" ? "/e-office/dashboard" : p);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const handleNavigate = (to: string) => {
    if (to === "/login") {
      if (window.location.pathname !== "/") {
        window.history.pushState({}, "", "/");
      }
      setCurrentPath("/");
      setStage("login");
      return;
    }
    if (to === "/modules") {
      if (window.location.pathname !== "/") {
        window.history.pushState({}, "", "/");
      }
      setCurrentPath("/");
      setStage("modules");
      return;
    }
    if (to === "/dak-track") {
      setStage("dak-track");
      return;
    }
    if (window.location.pathname !== to) {
      window.history.pushState({}, "", to);
    }
    setCurrentPath(to);
  };

  const cleanPath = currentPath.split("?")[0];
  const isCitizenModule = cleanPath.startsWith("/citizen-services");
  const isLandModule = cleanPath.startsWith("/land-property");
  const isGrievanceModule = cleanPath.startsWith("/grievance");
  const isHrmisModule = cleanPath.startsWith("/hrmis");
  const isMisModule = cleanPath.startsWith("/mis");
  const isProcurementModule = cleanPath.startsWith("/procurement");
  const activeModuleId = isCitizenModule
    ? "citizen-services"
    : isLandModule
      ? "land-property"
      : isGrievanceModule
        ? "grievance-support"
        : isHrmisModule
          ? "hrmis-payroll"
          : isMisModule
            ? "mis-analytics"
            : isProcurementModule
              ? "procurement-asset"
              : "e-office";
  const flattened = useMemo(
    () => getFlattenedMenuItems(activeModuleId),
    [activeModuleId],
  );
  const activeRoute = flattened.find((item) => item.to === cleanPath);

  if (cleanPath.startsWith("/public/mis")) {
    return (
      <MisPublicPortalPage
        currentPath={cleanPath}
        onNavigate={(to) => {
          handleNavigate(to);
        }}
      />
    );
  }

  if (cleanPath.startsWith("/vendor")) {
    return (
      <VendorPortalPage
        currentPath={cleanPath}
        onNavigate={(to) => {
          handleNavigate(to);
        }}
      />
    );
  }

  if (cleanPath.startsWith("/ess")) {
    const sub = cleanPath.replace("/ess", "").replace(/^\//, "").split("/")[0];
    const validEss: EssRoute[] = ["dashboard", "profile", "attendance", "leave", "pay-slips", "gpf", "acr", "requests"];
    const initialTab: EssRoute = validEss.includes(sub as EssRoute) ? (sub as EssRoute) : "dashboard";
    return <HrmisEssPortalPage initialTab={initialTab} onExitToErp={() => handleNavigate("/hrmis/dashboard")} />;
  }

  if (cleanPath.startsWith("/portal/grievance")) {
    const sub = cleanPath.replace("/portal/grievance", "").replace(/^\//, "").split("/")[0];
    const validTabs: CitizenGrievanceTab[] = ["home", "submit", "anonymous", "track", "my-complaints", "reply", "appeal", "rti", "help", "feedback"];
    const initialTab: CitizenGrievanceTab = validTabs.includes(sub as CitizenGrievanceTab)
      ? (sub as CitizenGrievanceTab)
      : "home";
    return <GrievanceCitizenPortalPage initialTab={initialTab} />;
  }

  if (cleanPath.startsWith("/portal/land")) {
    return (
      <LandPortalPage
        currentPath={cleanPath}
        onNavigate={(to) => {
          handleNavigate(to);
        }}
      />
    );
  }

  if (cleanPath.startsWith("/portal")) {
    return (
      <PublicCitizenPortal
        currentPath={cleanPath}
        onNavigate={(to) => {
          // Officer login must always route through /login — no direct workspace bypass
          handleNavigate(to);
        }}
      />
    );
  }

  if (stage === "dak-track") {
    return <PublicDakTrackPage onBackToLogin={() => setStage("login")} />;
  }

  if (stage === "login") {
  return (
      <LoginPage
        onLoginSuccess={() => setStage("modules")}
        onOpenDakTrack={() => setStage("dak-track")}
      />
    );
  }

  if (stage === "modules") {
  return (
      <ModuleSelectionPage
        onSelectModule={(entryPath) => {
          handleNavigate(entryPath);
          setStage("workspace");
        }}
        onLogout={() => {
          sessionStorage.removeItem("gov360_stage");
          setStage("login");
        }}
      />
    );
  }

  const deskModeMap: Record<string, DeskQueueMode> = {
    "/e-office/my-desk/inbox": "INBOX",
    "/e-office/my-desk/awaiting-approval": "AWAITING_APPROVAL",
    "/e-office/my-desk/returned": "RETURNED",
    "/e-office/my-desk/drafts": "DRAFTS",
    "/e-office/my-desk/sent": "SENT",
    "/e-office/my-desk/parked": "PARKED",
    "/e-office/my-desk/delegated": "DELEGATED",
  };
  const activeDeskMode = deskModeMap[cleanPath];

  const dakModeMap: Record<string, DakListMode> = {
    "/e-office/dak/unassigned": "UNASSIGNED",
    "/e-office/dak/citizen": "CITIZEN",
    "/e-office/dak/official": "OFFICIAL",
    "/e-office/dak/register-list": "REGISTER",
    "/e-office/dak/closed": "CLOSED",
  };
  const activeDakMode = dakModeMap[cleanPath];
  const nothiModeMap: Record<string, NothiListMode> = {
    "/e-office/nothi/running": "RUNNING",
    "/e-office/nothi/linked": "LINKED",
    "/e-office/nothi/closed": "CLOSED",
  };
  const activeNothiMode = nothiModeMap[cleanPath];
  const potroModeMap: Record<string, PotroListMode> = {
    "/e-office/potro/drafts": "DRAFTS",
    "/e-office/potro/awaiting-approval": "AWAITING_APPROVAL",
    "/e-office/potro/awaiting-jari": "AWAITING_JARI",
    "/e-office/potro/issued": "ISSUED",
    "/e-office/potro/follow-up": "FOLLOW_UP",
  };
  const activePotroMode = potroModeMap[cleanPath];
  const orderTypeMap: Record<string, PotroType> = {
    "/e-office/orders/office-orders": "OFFICE_ORDER",
    "/e-office/orders/circulars": "CIRCULAR",
    "/e-office/orders/office-memos": "OFFICE_MEMO",
    "/e-office/orders/notifications": "NOTIFICATION",
    "/e-office/orders/do-letters": "DO_LETTER",
  };
  const activeOrderType = orderTypeMap[cleanPath];
  const meetingsModeMap: Record<string, MeetingsMode> = {
    "/e-office/meetings/upcoming": "UPCOMING",
    "/e-office/meetings/notices": "NOTICES",
    "/e-office/meetings/draft-minutes": "DRAFT_MINUTES",
    "/e-office/meetings/approved-minutes": "APPROVED_MINUTES",
  };
  const activeMeetingsMode = meetingsModeMap[cleanPath];
  const libraryModeMap: Record<string, LibrarySectionMode> = {
    "/e-office/library/acts-rules": "ACTS_RULES",
    "/e-office/library/circulars": "CIRCULARS",
    "/e-office/library/forms": "FORMS",
    "/e-office/library/shared": "SHARED",
    "/e-office/library/my-documents": "MY_DOCUMENTS",
  };
  const activeLibraryMode = libraryModeMap[cleanPath];
  const archiveModeMap: Record<string, ArchiveMode> = {
    "/e-office/archive/retention": "RETENTION",
    "/e-office/archive/review-disposal": "REVIEW_DISPOSAL",
    "/e-office/archive/register": "REGISTER",
    "/e-office/archive/destruction": "DESTRUCTION",
    "/e-office/archive/physical": "PHYSICAL",
  };
  const activeArchiveMode = archiveModeMap[cleanPath];
  const reportModeMap: Record<string, ReportMode> = {
    "/e-office/reports/pendency": "PENDENCY",
    "/e-office/reports/disposal": "DISPOSAL",
    "/e-office/reports/dak": "DAK",
    "/e-office/reports/movement": "MOVEMENT",
    "/e-office/reports/potrojari": "POTROJARI",
    "/e-office/reports/performance": "PERFORMANCE",
  };
  const activeReportMode = reportModeMap[cleanPath];
  const settingsModeMap: Record<string, SettingsMode> = {
    "/e-office/settings/organogram": "ORGANOGRAM",
    "/e-office/settings/users": "USERS",
    "/e-office/settings/roles": "ROLES",
    "/e-office/settings/workflow": "WORKFLOW",
    "/e-office/settings/numbering": "NUMBERING",
    "/e-office/settings/letterhead": "LETTERHEAD",
    "/e-office/settings/d-nothi": "D_NOTHI",
    "/e-office/settings/audit-log": "AUDIT_LOG",
  };
  const activeSettingsMode = settingsModeMap[cleanPath];
  const potroEditorMatch =
    cleanPath.startsWith("/e-office/potro/") &&
    !potroModeMap[cleanPath] &&
    cleanPath !== "/e-office/potro/dispatch" &&
    cleanPath !== "/e-office/potro/templates"
      ? cleanPath.replace("/e-office/potro/", "")
      : null;
  const nothiDetailMatch =
    cleanPath.startsWith("/e-office/nothi/") &&
    cleanPath !== "/e-office/nothi/create" &&
    cleanPath !== "/e-office/nothi/guard-files" &&
    !activeNothiMode
      ? cleanPath.replace("/e-office/nothi/", "")
      : null;
  const dakDetailMatch = cleanPath.startsWith("/e-office/dak/") &&
    cleanPath !== "/e-office/dak/register" &&
    !activeDakMode
    ? cleanPath.replace("/e-office/dak/", "")
    : null;

  const cspQueueMap: Record<string, CspQueueMode> = {
    "/citizen-services/my-desk/inbox": "DESK_INBOX",
    "/citizen-services/my-desk/awaiting-action": "DESK_ACTION",
    "/citizen-services/my-desk/inspections": "DESK_INSPECTIONS",
    "/citizen-services/my-desk/query-returned": "DESK_QUERY",
    "/citizen-services/my-desk/counter-drafts": "DESK_COUNTER",
    "/citizen-services/my-desk/completed": "DESK_COMPLETED",
    "/citizen-services/my-desk/parked": "DESK_PARKED",
    "/citizen-services/applications/all": "ALL",
    "/citizen-services/applications/unassigned": "UNASSIGNED",
    "/citizen-services/applications/verification": "VERIFICATION",
    "/citizen-services/applications/query-sent": "QUERY_SENT",
    "/citizen-services/applications/inspection-pending": "INSPECTION_PENDING",
    "/citizen-services/applications/awaiting-approval": "AWAITING_APPROVAL",
    "/citizen-services/applications/approved": "APPROVED",
    "/citizen-services/applications/rejected": "REJECTED",
    "/citizen-services/applications/issued": "ISSUED",
    "/citizen-services/applications/closed": "CLOSED",
  };
  const activeCspQueue = cspQueueMap[cleanPath];
  const cspCatalogueMap: Record<string, CspCatalogueMode> = {
    "/citizen-services/catalogue/services": "SERVICES",
    "/citizen-services/catalogue/categories": "CATEGORIES",
    "/citizen-services/catalogue/charter": "CHARTER",
    "/citizen-services/catalogue/form-builder": "FORM_BUILDER",
    "/citizen-services/catalogue/checklists": "CHECKLISTS",
    "/citizen-services/catalogue/fee-schedule": "FEES",
  };
  const activeCspCatalogue = cspCatalogueMap[cleanPath];
  const cspCounterMap: Record<string, CspCounterMode> = {
    "/citizen-services/counter/new": "NEW",
    "/citizen-services/counter/drafts": "DRAFTS",
    "/citizen-services/counter/payment": "PAYMENT",
    "/citizen-services/counter/acknowledgement": "ACKNOWLEDGEMENT",
    "/citizen-services/counter/citizen-search": "CITIZEN_SEARCH",
  };
  const activeCspCounter = cspCounterMap[cleanPath];
  const cspCertMap: Record<string, CspCertMode> = {
    "/citizen-services/certificates/issue": "ISSUE",
    "/citizen-services/certificates/issued": "ISSUED",
    "/citizen-services/certificates/verify": "VERIFY",
    "/citizen-services/certificates/revoked": "REVOKED",
    "/citizen-services/certificates/templates": "TEMPLATES",
  };
  const activeCspCert = cspCertMap[cleanPath];
  const cspPaymentMap: Record<string, CspPaymentMode> = {
    "/citizen-services/payments/register": "REGISTER",
    "/citizen-services/payments/pending": "PENDING",
    "/citizen-services/payments/refunds": "REFUNDS",
    "/citizen-services/payments/reconciliation": "RECONCILIATION",
  };
  const activeCspPayment = cspPaymentMap[cleanPath];
  const cspCommMap: Record<string, CspCommMode> = {
    "/citizen-services/communication/notifications": "NOTIFICATIONS",
    "/citizen-services/communication/sms-email-log": "SMS_EMAIL_LOG",
    "/citizen-services/communication/notices": "NOTICES",
    "/citizen-services/communication/help-faq": "HELP_FAQ",
  };
  const activeCspComm = cspCommMap[cleanPath];
  const cspReportMap: Record<string, CspReportMode> = {
    "/citizen-services/reports/pendency-sla": "PENDENCY_SLA",
    "/citizen-services/reports/disposal": "DISPOSAL",
    "/citizen-services/reports/service-wise": "SERVICE_WISE",
    "/citizen-services/reports/officer-performance": "OFFICER_PERFORMANCE",
    "/citizen-services/reports/payments": "PAYMENTS",
    "/citizen-services/reports/feedback": "FEEDBACK",
    "/citizen-services/reports/charter-compliance": "CHARTER_COMPLIANCE",
  };
  const activeCspReport = cspReportMap[cleanPath];
  const cspSettingsMap: Record<string, CspSettingsMode> = {
    "/citizen-services/settings/service-area": "SERVICE_AREA",
    "/citizen-services/settings/users-roles": "USERS_ROLES",
    "/citizen-services/settings/workflow": "WORKFLOW",
    "/citizen-services/settings/sla-escalation": "SLA_ESCALATION",
    "/citizen-services/settings/numbering": "NUMBERING",
    "/citizen-services/settings/notification-templates": "NOTIFICATION_TEMPLATES",
    "/citizen-services/settings/integrations": "INTEGRATIONS",
    "/citizen-services/settings/audit-log": "AUDIT_LOG",
  };
  const landDeskMap: Record<string, LandDeskMode> = {
    "/land-property/my-desk/inbox": "INBOX",
    "/land-property/my-desk/awaiting-approval": "AWAITING_APPROVAL",
    "/land-property/my-desk/returned": "RETURNED",
    "/land-property/my-desk/field-tasks": "FIELD_TASKS",
    "/land-property/my-desk/parked": "PARKED",
  };
  const activeLandDesk = landDeskMap[cleanPath];
  const landRegisterMap: Record<string, LandRegisterMode> = {
    "/land-property/land-register/all": "ALL",
    "/land-property/land-register/buildings": "BUILDINGS",
    "/land-property/land-register/mouza-wise": "MOUZA_WISE",
    "/land-property/land-register/mutation-pending": "MUTATION_PENDING",
    "/land-property/land-register/vacant": "VACANT",
  };
  const activeLandRegister = landRegisterMap[cleanPath];
  const landDocMap: Record<string, LandDocMode> = {
    "/land-property/documents/vault": "VAULT",
    "/land-property/documents/deeds-khatian": "DEEDS_KHATIAN",
    "/land-property/documents/maps-porcha": "MAPS_PORCHA",
    "/land-property/documents/missing": "MISSING",
    "/land-property/documents/certified-copy": "CERTIFIED_COPY",
  };
  const activeLandDoc = landDocMap[cleanPath];
  const landMutationMap: Record<string, LandMutationMode> = {
    "/land-property/mutation/new": "NEW",
    "/land-property/mutation/verification": "VERIFICATION",
    "/land-property/mutation/hearing-objection": "HEARING",
    "/land-property/mutation/awaiting-dcr": "AWAITING_DCR",
    "/land-property/mutation/rejected": "REJECTED",
    "/land-property/mutation/register": "REGISTER",
  };
  const activeLandMutation = landMutationMap[cleanPath];
  const landCorrMap: Record<string, LandCorrMode> = {
    "/land-property/correspondence/notices": "NOTICES",
    "/land-property/correspondence/applications": "APPLICATIONS",
    "/land-property/correspondence/inter-ministry": "INTER_MINISTRY",
    "/land-property/correspondence/replies-awaited": "REPLIES_AWAITED",
    "/land-property/correspondence/register": "REGISTER",
  };
  const activeLandCorr = landCorrMap[cleanPath];
  const landLeaseMap: Record<string, LandLeaseMode> = {
    "/land-property/lease-allotment/applications": "APPLICATIONS",
    "/land-property/lease-allotment/active": "ACTIVE",
    "/land-property/lease-allotment/allotments": "ALLOTMENTS",
    "/land-property/lease-allotment/rent-dues": "RENT_DUES",
    "/land-property/lease-allotment/expiry-renewal": "EXPIRY_RENEWAL",
  };
  const activeLandLease = landLeaseMap[cleanPath];
  const landLegalMap: Record<string, LandLegalMode> = {
    "/land-property/encroachment-legal/cases": "CASES",
    "/land-property/encroachment-legal/boundary-disputes": "BOUNDARY",
    "/land-property/encroachment-legal/court-cases": "COURT_CASES",
    "/land-property/encroachment-legal/stay-restriction": "STAY",
    "/land-property/encroachment-legal/eviction": "EVICTION",
  };
  const activeLandLegal = landLegalMap[cleanPath];
  const landAcqMap: Record<string, LandAcqMode> = {
    "/land-property/acquisition-handover/cases": "CASES",
    "/land-property/acquisition-handover/award-payment": "AWARD_PAYMENT",
    "/land-property/acquisition-handover/handover-takeover": "HANDOVER",
    "/land-property/acquisition-handover/office-transfer": "OFFICE_TRANSFER",
    "/land-property/acquisition-handover/gazette": "GAZETTE",
  };
  const activeLandAcq = landAcqMap[cleanPath];
  const landTaxMap: Record<string, LandTaxMode> = {
    "/land-property/tax-valuation/ld-tax": "LD_TAX",
    "/land-property/tax-valuation/holding-tax": "HOLDING_TAX",
    "/land-property/tax-valuation/dues-notices": "DUES_NOTICES",
    "/land-property/tax-valuation/valuation": "VALUATION",
    "/land-property/tax-valuation/maintenance": "MAINTENANCE",
  };
  const activeLandTax = landTaxMap[cleanPath];
  const landSurveyMap: Record<string, LandSurveyMode> = {
    "/land-property/survey-map/mouza-map": "MOUZA_MAP",
    "/land-property/survey-map/demarcation": "DEMARCATION",
    "/land-property/survey-map/survey-reports": "SURVEY_REPORTS",
    "/land-property/survey-map/mismatch": "MISMATCH",
  };
  const activeLandSurvey = landSurveyMap[cleanPath];
  const landReportMap: Record<string, LandReportMode> = {
    "/land-property/reports/portfolio": "PORTFOLIO",
    "/land-property/reports/mutation-pendency": "MUTATION_PENDENCY",
    "/land-property/reports/lease-rent": "LEASE_RENT",
    "/land-property/reports/encroachment": "ENCROACHMENT",
    "/land-property/reports/tax-dues": "TAX_DUES",
    "/land-property/reports/audit-trail": "AUDIT_TRAIL",
  };
  const activeLandReport = landReportMap[cleanPath];
  const landSettingsMap: Record<string, LandSettingsMode> = {
    "/land-property/settings/offices": "OFFICES",
    "/land-property/settings/mouza": "MOUZA",
    "/land-property/settings/approval-chain": "APPROVAL_CHAIN",
    "/land-property/settings/fee-sla": "FEE_SLA",
    "/land-property/settings/land-class-tax": "LAND_CLASS_TAX",
    "/land-property/settings/document-types": "DOCUMENT_TYPES",
    "/land-property/settings/audit-log": "AUDIT_LOG",
  };
  const activeLandSettings = landSettingsMap[cleanPath];
  const landProfileMatch =
    cleanPath.startsWith("/land-property/land-register/") && !activeLandRegister
      ? cleanPath.replace("/land-property/land-register/", "")
      : null;
  const activeCspSettings = cspSettingsMap[cleanPath];
  return (
    <AppShell
      activeModule={activeModuleId}
      moduleTitle="Pakiza Gov360"
      moduleSubtitle={
        isCitizenModule
          ? language === "bn"
            ? "নাগরিক সেবা পোর্টাল"
            : "Citizen Services Portal"
          : isLandModule
            ? language === "bn"
              ? "ভূমি ও সম্পত্তি ব্যবস্থাপনা"
              : "Land & Property Management"
            : isGrievanceModule
              ? language === "bn"
                ? "অভিযোগ ও নাগরিক সহায়তা"
                : "Grievance & Citizen Support"
              : isHrmisModule
                ? language === "bn"
                  ? "এইচআরএমআইএস ও পে-রোল"
                  : "HRMIS & Payroll"
                : isMisModule
                  ? language === "bn"
                    ? "এমআইএস ও অ্যানালিটিক্স ড্যাশবোর্ড"
                    : "MIS & Analytics Dashboard"
                  : isProcurementModule
                    ? language === "bn"
                      ? "ক্রয় ও সম্পদ ব্যবস্থাপনা"
                      : "Procurement & Asset Management"
                    : language === "bn"
                ? "ই-অফিস ও ই-ফাইল"
                : "e-Office & e-File"
      }
      moduleBadge="GOV"
      badgeCounts={
        isCitizenModule
          ? cspBadgeCounts
          : isLandModule
            ? landBadgeCounts
            : isGrievanceModule
              ? grsBadgeCounts
              : isHrmisModule
                ? hrmisBadgeCounts
                : isMisModule || isProcurementModule
                  ? {}
                  : badgeCounts
      }
      currentPath={cleanPath}
      onNavigate={handleNavigate}
    >
            {isProcurementModule ? (
              cleanPath === "/procurement/dashboard" ? (
                <ProcurementDashboardPage onNavigate={handleNavigate} />
              ) : cleanPath.startsWith("/procurement/my-desk") ? (
                <ProcMyDeskPage currentPath={cleanPath} onNavigate={handleNavigate} />
              ) : cleanPath.startsWith("/procurement/planning") ? (
                <ProcPlanningPage currentPath={cleanPath} onNavigate={handleNavigate} />
              ) : cleanPath.startsWith("/procurement/tendering/packages/") ? (
                <PackageProfilePage
                  packageId={cleanPath.replace("/procurement/tendering/packages/", "")}
                  onNavigate={handleNavigate}
                />
              ) : cleanPath.startsWith("/procurement/tendering") ? (
                <ProcTenderingPage currentPath={cleanPath} onNavigate={handleNavigate} />
              ) : cleanPath.startsWith("/procurement/contracts") ? (
                <ProcContractsPage currentPath={cleanPath} onNavigate={handleNavigate} />
              ) : cleanPath.startsWith("/procurement/store") ? (
                <ProcStorePage currentPath={cleanPath} onNavigate={handleNavigate} />
              ) : cleanPath.startsWith("/procurement/assets") ? (
                <ProcAssetsPage currentPath={cleanPath} onNavigate={handleNavigate} />
              ) : cleanPath.startsWith("/procurement/fleet") ? (
                <ProcFleetPage currentPath={cleanPath} onNavigate={handleNavigate} />
              ) : cleanPath.startsWith("/procurement/disposal") ? (
                <ProcDisposalPage currentPath={cleanPath} onNavigate={handleNavigate} />
              ) : cleanPath.startsWith("/procurement/vendors") ? (
                <ProcVendorsPage currentPath={cleanPath} onNavigate={handleNavigate} />
              ) : cleanPath.startsWith("/procurement/reports") ? (
                <ProcReportsPage currentPath={cleanPath} onNavigate={handleNavigate} />
              ) : cleanPath.startsWith("/procurement/settings") ? (
                <ProcSettingsPage currentPath={cleanPath} onNavigate={handleNavigate} />
              ) : (
        <div className="space-y-4">
          <div className="rounded-2xl bg-card border border-border/80 p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-primary">
                {language === "bn"
                  ? `${activeRoute?.parentBn || "ক্রয় ও সম্পদ"} • মডিউল ০৬`
                  : `${activeRoute?.parentEn || "Procurement & Asset"} • Module 06`}
              </div>
              <h2 className="text-lg font-extrabold text-foreground">
                {activeRoute
                  ? language === "bn"
                    ? activeRoute.labelBn
                    : activeRoute.labelEn
                  : language === "bn"
                    ? "ক্রয় ও সম্পদ সারসংক্ষেপ"
                    : "Procurement & Asset Overview"}
              </h2>
              <p className="text-xs text-muted-foreground">
                Route: <code className="text-primary font-semibold">{cleanPath}</code>
                {" • "}
                Active Role:{" "}
                <span className="font-bold text-foreground">
                  {language === "bn" ? profile.labelBn : profile.labelEn} ({activeRole})
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleNavigate("/e-office/dashboard")}
              className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>{language === "bn" ? "ই-অফিসে ফিরুন" : "Switch to e-Office"}</span>
              <ArrowRight className="size-3.5" />
            </button>
          </div>
          <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-10 text-center space-y-2">
            <div className="text-sm font-extrabold text-foreground">
              {language === "bn"
                ? "ক্রয় ও সম্পদ সাইডবার মেনু ও রাউট সফলভাবে যুক্ত হয়েছে"
                : "Procurement & Asset sidebar menu & route wired successfully"}
            </div>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              {language === "bn"
                ? `এই মডিউলের ${flattened.length}টি মেনু এন্ট্রি অন্য মডিউলের একই টপবার ও সাইডবারে যুক্ত করা হয়েছে। পরবর্তী ধাপে পেজগুলো তৈরি করা হবে।`
                : `All ${flattened.length} Procurement & Asset menu entries are live inside the exact same Topbar & Sidebar shell as the other modules. Ready for page-by-page design next.`}
            </p>
          </div>
        </div>
              )
      ) : isMisModule ? (
        cleanPath.startsWith("/mis/my-desk") ? (
          <MisMyDeskPage currentPath={cleanPath} onNavigate={handleNavigate} />
        ) : cleanPath.startsWith("/mis/performance") ? (
          <MisPerformancePage currentPath={cleanPath} onNavigate={handleNavigate} />
        ) : cleanPath.startsWith("/mis/analytics/revenue") ||
          cleanPath.startsWith("/mis/analytics/budget-adp") ||
          cleanPath.startsWith("/mis/analytics/procurement-asset") ||
          cleanPath.startsWith("/mis/analytics/hrmis") ? (
          <MisDomainFinancePage currentPath={cleanPath} onNavigate={handleNavigate} />
        ) : cleanPath.startsWith("/mis/analytics") ? (
          <MisDomainOpsPage currentPath={cleanPath} onNavigate={handleNavigate} />
        ) : cleanPath.startsWith("/mis/gis") ? (
          <MisGisPage currentPath={cleanPath} onNavigate={handleNavigate} />
        ) : cleanPath.startsWith("/mis/reports") ? (
          <MisReportsPage currentPath={cleanPath} onNavigate={handleNavigate} />
        ) : cleanPath.startsWith("/mis/governance") ? (
          <MisGovernancePage currentPath={cleanPath} onNavigate={handleNavigate} />
        ) : cleanPath.startsWith("/mis/settings") ? (
          <MisSettingsPage currentPath={cleanPath} onNavigate={handleNavigate} />
        ) : (
          <MisExecutivePage currentPath={cleanPath} onNavigate={handleNavigate} />
        )
      ) : isHrmisModule ? (
        cleanPath === "/hrmis/dashboard" || cleanPath === "/hrmis" ? (
          <HrmisDashboardPage onNavigate={handleNavigate} />
        ) : cleanPath.startsWith("/hrmis/my-desk/") ? (
          <HrmisMyDeskPage
            section={(cleanPath.replace("/hrmis/my-desk/", "").split("/")[0] || "inbox") as HrmisDeskSection}
          />
        ) : cleanPath.startsWith("/hrmis/organogram/") ? (
          <HrmisOrganogramPage
            section={(cleanPath.replace("/hrmis/organogram/", "").split("/")[0] || "tree") as OrganogramSection}
          />
        ) : cleanPath === "/hrmis/employees/new" ? (
          <HrmisEmployeeFormPage
            onBack={() => handleNavigate("/hrmis/employees/directory")}
            onSaved={(id) => handleNavigate(`/hrmis/employees/${id}`)}
          />
        ) : cleanPath.startsWith("/hrmis/employees/") && cleanPath.endsWith("/edit") ? (
          <HrmisEmployeeFormPage
            employeeId={cleanPath.replace("/hrmis/employees/", "").replace("/edit", "")}
            onBack={() => handleNavigate("/hrmis/employees/directory")}
            onSaved={(id) => handleNavigate(`/hrmis/employees/${id}`)}
          />
        ) : cleanPath.startsWith("/hrmis/employees/") && !["directory", "service-book", "separated"].includes(cleanPath.replace("/hrmis/employees/", "").split("/")[0]) ? (
          <HrmisEmployeeProfilePage
            employeeId={cleanPath.replace("/hrmis/employees/", "").split("/")[0]}
            onBack={() => handleNavigate("/hrmis/employees/directory")}
            onEdit={(id) => handleNavigate(`/hrmis/employees/${id}/edit`)}
          />
        ) : cleanPath.startsWith("/hrmis/employees/") ? (
          <HrmisEmployeeRegisterPage
            section={(cleanPath.replace("/hrmis/employees/", "").split("/")[0] || "directory") as EmployeeRegisterSection}
            onNavigate={handleNavigate}
          />
        ) : cleanPath.startsWith("/hrmis/recruitment/") ? (
          <HrmisRecruitmentPage
            section={(cleanPath.replace("/hrmis/recruitment/", "").split("/")[0] || "requisitions") as RecruitmentSection}
          />
        ) : cleanPath.startsWith("/hrmis/posting/") ? (
          <HrmisPostingPage
            section={(cleanPath.replace("/hrmis/posting/", "").split("/")[0] || "orders") as PostingSection}
          />
        ) : cleanPath.startsWith("/hrmis/attendance/") ? (
          <HrmisLeaveAttendancePage
            section={(cleanPath.replace("/hrmis/attendance/", "").split("/")[0] || "daily") as AttendanceSection}
          />
        ) : cleanPath.startsWith("/hrmis/acr/") ? (
          <HrmisAcrCompliancePage
            section={(cleanPath.replace("/hrmis/acr/", "").split("/")[0] || "cycles") as AcrSection}
          />
        ) : cleanPath.startsWith("/hrmis/promotion/") ? (
          <HrmisPromotionPage
            section={(cleanPath.replace("/hrmis/promotion/", "").split("/")[0] || "gradation") as PromotionSection}
          />
        ) : cleanPath.startsWith("/hrmis/payroll/") ? (
          <HrmisPayrollPage
            section={(cleanPath.replace("/hrmis/payroll/", "").split("/")[0] || "pay-bill") as PayrollSection}
          />
        ) : cleanPath.startsWith("/hrmis/retirement/") ? (
          <HrmisRetirementPage
            section={(cleanPath.replace("/hrmis/retirement/", "").split("/")[0] || "gpf-accounts") as RetirementSection}
          />
        ) : cleanPath.startsWith("/hrmis/disciplinary/") ? (
          <HrmisDisciplinaryPage
            section={(cleanPath.replace("/hrmis/disciplinary/", "").split("/")[0] || "proceedings") as DisciplinarySection}
          />
        ) : cleanPath.startsWith("/hrmis/reports/") ? (
          <HrmisReportsPage
            section={(cleanPath.replace("/hrmis/reports/", "").split("/")[0] || "manpower") as ReportsSection}
          />
        ) : cleanPath.startsWith("/hrmis/settings/") ? (
          <HrmisSettingsPage
            section={(cleanPath.replace("/hrmis/settings/", "").split("/")[0] || "institution") as HrmisSettingsSection}
          />
        ) : (
          <HrmisDashboardPage onNavigate={handleNavigate} />
        )
      ) : isGrievanceModule ? (
        cleanPath === "/grievance/dashboard" || cleanPath === "/grievance" ? (
          <GrievanceDashboardPage onNavigate={handleNavigate} />
        ) : cleanPath.startsWith("/grievance/my-desk/") ? (
          <GrievanceMyDeskPage
            section={(cleanPath.split("/")[3] || "assigned") as MyDeskSection}
          />
        ) : cleanPath.startsWith("/grievance/register/") ? (
          <GrievanceRegisterPage
            section={(cleanPath.split("/")[3] || "all") as RegisterSection}
          />
        ) : cleanPath.startsWith("/grievance/intake/") ? (
          <GrievanceIntakePage
            section={(cleanPath.split("/")[3] || "new") as IntakeSection}
          />
        ) : cleanPath.startsWith("/grievance/triage/") ? (
          <GrievanceTriagePage
            section={(cleanPath.split("/")[3] || "unassigned") as TriageSection}
          />
        ) : cleanPath.startsWith("/grievance/investigation/") ? (
          <GrievanceInvestigationPage
            section={(cleanPath.split("/")[3] || "queue") as InvestigationSection}
          />
        ) : cleanPath.startsWith("/grievance/correspondence/") ? (
          <GrievanceCorrespondencePage
            section={(cleanPath.split("/")[3] || "queries") as CorrespondenceSection}
          />
        ) : cleanPath.startsWith("/grievance/resolution/") ? (
          <GrievanceResolutionPage
            section={(cleanPath.split("/")[3] || "drafts") as ResolutionSection}
          />
        ) : cleanPath.startsWith("/grievance/appeal/") ? (
          <GrievanceAppealPage
            section={(cleanPath.split("/")[3] || "queue") as AppealSection}
          />
        ) : cleanPath.startsWith("/grievance/support/") ? (
          <GrievanceSupportPage
            section={(cleanPath.split("/")[3] || "tickets") as SupportSection}
          />
        ) : cleanPath.startsWith("/grievance/sensitive/") ? (
          <GrievanceSensitivePage
            section={(cleanPath.split("/")[3] || "whistleblower") as SensitiveSection}
          />
        ) : cleanPath.startsWith("/grievance/reports/") ? (
          <GrievanceReportsPage
            section={(cleanPath.split("/")[3] || "grs-monthly") as ReportSection}
          />
        ) : cleanPath.startsWith("/grievance/settings/") ? (
          <GrievanceSettingsPage
            section={(cleanPath.split("/")[3] || "types") as SettingsSection}
          />
        ) : (
          <GrievanceDashboardPage onNavigate={handleNavigate} />
        )
      ) : isLandModule ? (
        cleanPath === "/land-property/dashboard" ? (
          <LandDashboardPage onNavigate={handleNavigate} />
        ) : activeLandDesk ? (
          <MyDeskQueuePage mode={activeLandDesk} onNavigate={handleNavigate} />
        ) : activeLandRegister ? (
          <LandRegisterPage mode={activeLandRegister} onNavigate={handleNavigate} />
        ) : landProfileMatch ? (
          <LandProfilePage landId={landProfileMatch} onNavigate={handleNavigate} />
        ) : activeLandDoc ? (
          <LandDocumentsPage mode={activeLandDoc} onNavigate={handleNavigate} />
        ) : activeLandMutation ? (
          <LandMutationPage mode={activeLandMutation} onNavigate={handleNavigate} />
        ) : activeLandCorr ? (
          <LandCorrespondencePage mode={activeLandCorr} onNavigate={handleNavigate} />
        ) : activeLandLease ? (
          <LandLeasePage mode={activeLandLease} onNavigate={handleNavigate} />
        ) : activeLandLegal ? (
          <LandLegalPage mode={activeLandLegal} onNavigate={handleNavigate} />
        ) : activeLandAcq ? (
          <LandAcquisitionPage mode={activeLandAcq} onNavigate={handleNavigate} />
        ) : activeLandTax ? (
          <LandTaxPage mode={activeLandTax} onNavigate={handleNavigate} />
        ) : activeLandSurvey ? (
          <LandSurveyPage mode={activeLandSurvey} onNavigate={handleNavigate} />
        ) : activeLandReport ? (
          <LandReportsPage mode={activeLandReport} onNavigate={handleNavigate} />
        ) : activeLandSettings ? (
          <LandSettingsPage mode={activeLandSettings} onNavigate={handleNavigate} />
        ) : activeLandAcq ? (
          <LandAcquisitionPage mode={activeLandAcq} onNavigate={handleNavigate} />
        ) : activeLandTax ? (
          <LandTaxPage mode={activeLandTax} onNavigate={handleNavigate} />
        ) : activeLandSurvey ? (
          <LandSurveyPage mode={activeLandSurvey} onNavigate={handleNavigate} />
        ) : activeLandReport ? (
          <LandReportsPage mode={activeLandReport} onNavigate={handleNavigate} />
        ) : activeLandSettings ? (
          <LandSettingsPage mode={activeLandSettings} onNavigate={handleNavigate} />
        ) : (
        <div className="space-y-4">
          <div className="rounded-2xl bg-card border border-border/80 p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-primary">
                {language === "bn"
                  ? `${activeRoute?.parentBn || "ভূমি ও সম্পত্তি"} • মডিউল ০৪`
                  : `${activeRoute?.parentEn || "Land & Property"} • Module 04`}
              </div>
              <h2 className="text-lg font-extrabold text-foreground">
                {activeRoute
                  ? language === "bn"
                    ? activeRoute.labelBn
                    : activeRoute.labelEn
                  : language === "bn"
                    ? "ভূমি ও সম্পত্তি ড্যাশবোর্ড"
                    : "Land & Property Dashboard"}
              </h2>
              <p className="text-xs text-muted-foreground">
                Route: <code className="text-primary font-semibold">{cleanPath}</code>
                {" • "}
                Active Role:{" "}
                <span className="font-bold text-foreground">
                  {language === "bn" ? profile.labelBn : profile.labelEn} ({activeRole})
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleNavigate("/e-office/dashboard")}
              className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>{language === "bn" ? "ই-অফিসে ফিরুন" : "Switch to e-Office"}</span>
              <ArrowRight className="size-3.5" />
            </button>
          </div>
          <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-10 text-center space-y-2">
            <div className="text-sm font-extrabold text-foreground">
              {language === "bn"
                ? "ভূমি ও সম্পত্তি সাইডবার মেনু ও রাউট সফলভাবে যুক্ত হয়েছে"
                : "Land & Property sidebar menu & route wired successfully"}
            </div>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              {language === "bn"
                ? `এই মডিউলের ${flattened.length}টি মেনু এন্ট্রি ই-অফিস ও নাগরিক সেবার একই টপবার ও সাইডবারে যুক্ত করা হয়েছে। পরবর্তী ধাপে পেজগুলো তৈরি করা হবে।`
                : `All ${flattened.length} Land & Property menu entries are live inside the exact same Topbar & Sidebar shell as e-Office and Citizen Services. Ready for page-by-page design next.`}
            </p>
          </div>
        </div>
        )
      ) : isCitizenModule ? (
        cleanPath === "/citizen-services/dashboard" ? (
          <OfficerDashboardPage onNavigate={handleNavigate} />
        ) : activeCspQueue ? (
          <ApplicationsListPage mode={activeCspQueue} onNavigate={handleNavigate} />
        ) : activeCspCatalogue ? (
          <ServiceCataloguePage mode={activeCspCatalogue} onNavigate={handleNavigate} />
        ) : activeCspCounter ? (
          <AssistedCounterPage mode={activeCspCounter} onNavigate={handleNavigate} />
        ) : activeCspCert ? (
          <CertificatesPage mode={activeCspCert} onNavigate={handleNavigate} />
        ) : activeCspPayment ? (
          <PaymentsPage mode={activeCspPayment} onNavigate={handleNavigate} />
        ) : activeCspComm ? (
          <CommunicationPage mode={activeCspComm} onNavigate={handleNavigate} />
        ) : activeCspReport ? (
          <CspReportsPage mode={activeCspReport} onNavigate={handleNavigate} />
        ) : activeCspSettings ? (
          <CspSettingsPage mode={activeCspSettings} onNavigate={handleNavigate} />
        ) : (
        <div className="space-y-4">
          <div className="rounded-2xl bg-card border border-border/80 p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-primary">
                {language === "bn"
                  ? `${activeRoute?.parentBn || "নাগরিক সেবা"} • মডিউল ০২`
                  : `${activeRoute?.parentEn || "Citizen Services"} • Module 02`}
              </div>
              <h2 className="text-lg font-extrabold text-foreground">
                {activeRoute
                  ? language === "bn"
                    ? activeRoute.labelBn
                    : activeRoute.labelEn
                  : language === "bn"
                    ? "নাগরিক সেবা ড্যাশবোর্ড"
                    : "Citizen Services Dashboard"}
              </h2>
              <p className="text-xs text-muted-foreground">
                Route: <code className="text-primary font-semibold">{cleanPath}</code>
                {" • "}
                Active Role:{" "}
                <span className="font-bold text-foreground">
                  {language === "bn" ? profile.labelBn : profile.labelEn} ({activeRole})
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleNavigate("/e-office/dashboard")}
              className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>{language === "bn" ? "ই-অফিসে ফিরুন" : "Switch to e-Office"}</span>
              <ArrowRight className="size-3.5" />
            </button>
          </div>
          <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-10 text-center space-y-2">
            <div className="text-sm font-extrabold text-foreground">
              {language === "bn"
                ? "সাইডবার মেনু ও রাউট সফলভাবে যুক্ত হয়েছে"
                : "Sidebar menu & route wired successfully"}
            </div>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              {language === "bn"
                ? `এই মডিউলের ${flattened.length}টি মেনু এন্ট্রি ই-অফিসের একই টপবার ও সাইডবারে যুক্ত করা হয়েছে। পরবর্তী ধাপে পেজগুলো তৈরি করা হবে।`
                : `All ${flattened.length} Citizen Services menu entries are now live inside the exact same Topbar & Sidebar shell as e-Office. Ready for phase-by-phase page build.`}
            </p>
          </div>
        </div>
        )
      ) : cleanPath === "/e-office/dashboard" ? (
        <DashboardPage onNavigate={handleNavigate} />
      ) : activeDeskMode ? (
        <DeskQueuePage mode={activeDeskMode} onNavigate={handleNavigate} />
      ) : cleanPath === "/e-office/dak/register" ? (
        <RegisterDakPage onNavigate={handleNavigate} />
      ) : activeDakMode ? (
        <DakListPage mode={activeDakMode} onNavigate={handleNavigate} />
      ) : dakDetailMatch ? (
        <DakDetailPage dakId={dakDetailMatch} onNavigate={handleNavigate} />
      ) : cleanPath === "/e-office/nothi/create" ? (
        <CreateNothiPage key={currentPath} onNavigate={handleNavigate} />
      ) : cleanPath === "/e-office/nothi/guard-files" ? (
        <GuardFilePage onNavigate={handleNavigate} />
      ) : activeNothiMode ? (
        <NothiListPage mode={activeNothiMode} onNavigate={handleNavigate} />
      ) : nothiDetailMatch ? (
        <NothiDetailPage nothiId={nothiDetailMatch} onNavigate={handleNavigate} />
      ) : cleanPath === "/e-office/noting/awaiting-decision" ? (
        <NotingQueuePage mode="AWAITING_DECISION" onNavigate={handleNavigate} />
      ) : cleanPath === "/e-office/noting/returned" ? (
        <NotingQueuePage mode="RETURNED" onNavigate={handleNavigate} />
      ) : cleanPath === "/e-office/noting/decisions" ? (
        <ApprovedDecisionsPage onNavigate={handleNavigate} />
      ) : cleanPath === "/e-office/noting/uo-notes" ? (
        <UoNotesPage onNavigate={handleNavigate} />
      ) : activePotroMode ? (
        <PotroListPage mode={activePotroMode} onNavigate={handleNavigate} />
      ) : potroEditorMatch ? (
        <PotroEditorPage key={currentPath} potroId={potroEditorMatch} onNavigate={handleNavigate} />
      ) : cleanPath === "/e-office/potro/dispatch" ? (
        <DispatchRegisterPage onNavigate={handleNavigate} />
      ) : cleanPath === "/e-office/potro/templates" ? (
        <PotroTemplatesPage onNavigate={handleNavigate} />
      ) : activeOrderType ? (
        <OrdersCircularsPage potroType={activeOrderType} onNavigate={handleNavigate} />
      ) : activeMeetingsMode ? (
        <MeetingsListPage mode={activeMeetingsMode} onNavigate={handleNavigate} />
      ) : cleanPath === "/e-office/meetings/action-points" ? (
        <ActionPointsPage onNavigate={handleNavigate} />
      ) : activeLibraryMode ? (
        <DocumentLibraryPage mode={activeLibraryMode} onNavigate={handleNavigate} />
      ) : activeArchiveMode ? (
        <ArchivePage mode={activeArchiveMode} onNavigate={handleNavigate} />
      ) : activeReportMode ? (
        <ReportAnalyticsPage mode={activeReportMode} onNavigate={handleNavigate} />
      ) : activeSettingsMode ? (
        activeRole === "SUPER_ADMIN" ||
        activeRole === "ADMIN" ||
        (activeSettingsMode === "AUDIT_LOG" && (activeRole === "AUTH" || activeRole === "AUD")) ? (
          <SettingsPage mode={activeSettingsMode} onNavigate={handleNavigate} />
        ) : (
          <div className="rounded-xl bg-card border border-destructive/30 p-8 max-w-xl mx-auto mt-10 text-center space-y-3 shadow-xs">
            <div className="size-12 rounded-full bg-destructive/12 text-destructive mx-auto flex items-center justify-center">
              <ShieldCheck className="size-6" />
            </div>
            <h2 className="text-base font-extrabold text-foreground">
              {language === "bn" ? "প্রবেশাধিকার সংরক্ষিত" : "Access Restricted"}
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {language === "bn"
                ? "সেটিংস ও সিস্টেম প্রশাসন শুধুমাত্র সুপার অ্যাডমিন এবং অফিস অ্যাডমিনের জন্য অনুমোদিত।"
                : `Settings & System Administration are restricted to Super Admin and Office Admin roles. Current role: ${profile.labelEn}.`}
            </p>
            <button
              type="button"
              onClick={() => handleNavigate("/e-office/dashboard")}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              {language === "bn" ? "ড্যাশবোর্ডে ফিরুন" : "Back to Dashboard"}
            </button>
          </div>
        )
      ) : (
        <div className="space-y-5 max-w-6xl">
        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-muted-foreground flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStage("modules")}
              className="hover:text-primary transition-colors cursor-pointer"
            >
              {language === "bn" ? "মডিউলসমূহ" : "Modules"}
            </button>
            <span>/</span>
            <span>{language === "bn" ? "ই-অফিস" : "e-Office"}</span>
            {activeRoute && (
              <>
                <span>/</span>
                <span className="text-foreground font-semibold">
                  {language === "bn" ? activeRoute.labelBn : activeRoute.labelEn}
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-success/15 text-success text-[10px] font-bold inline-flex items-center gap-1">
              <CheckCircle2 className="size-3" />
              {language === "bn" ? "শেল ও নেভিগেশন প্রস্তুত" : "Shell & Navigation Ready"}
            </span>
          </div>
        </div>

        {/* Active Route Shell Card */}
        <div className="rounded-2xl bg-card border border-border/80 p-6 shadow-xs relative overflow-hidden">
          <div
            className="absolute inset-x-0 top-0 h-[3px]"
            style={{ background: "var(--gradient-primary)" }}
          />
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-[10px] font-extrabold uppercase tracking-widest text-primary">
                {language === "bn"
                  ? "পাকিজা গভ৩৬০ • মডিউল ০১ (ফ্রন্টএন্ড শেল)"
                  : "Pakiza Gov360 • Module 01 (Frontend Shell)"}
              </div>
              <h2 className="text-xl font-extrabold tracking-tight text-foreground">
                {activeRoute
                  ? language === "bn"
                    ? activeRoute.labelBn
                    : activeRoute.labelEn
                  : language === "bn"
                    ? "ই-অফিস ড্যাশবোর্ড"
                    : "e-Office Dashboard"}
              </h2>
              <p className="text-xs text-muted-foreground">
                Route: <code className="text-primary font-semibold">{currentPath}</code>
                {" • "}
                Active Role:{" "}
                <span className="font-bold text-foreground">
                  {language === "bn" ? profile.labelBn : profile.labelEn} ({activeRole})
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleNavigate("/e-office/dak/register")}
              className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold uppercase tracking-wide inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <span>{language === "bn" ? "ডাক নিবন্ধন" : "Register Dak"}</span>
              <ArrowRight className="size-3.5" />
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl bg-card border border-border/80 p-4 space-y-2 shadow-xs">
            <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <FolderTree className="size-4" />
            </div>
            <div className="text-xs font-extrabold uppercase tracking-wide text-foreground">
              {language === "bn" ? "২-স্তরের সাইডবার মেনু" : "2-Level Sidebar Menu"}
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              {flattened.length} mapped sub-routes across 11 groups with live role filtering,
              amber count badges, and persisted open state.
            </p>
          </div>

          <div className="rounded-xl bg-card border border-border/80 p-4 space-y-2 shadow-xs">
            <div className="size-8 rounded-lg bg-violet/15 text-violet flex items-center justify-center">
              <Layers className="size-4" />
            </div>
            <div className="text-xs font-extrabold uppercase tracking-wide text-foreground">
              {language === "bn" ? "টপবার কন্ট্রোল" : "Topbar Controls"}
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Includes ⌘K global menu search, EN/বাং toggle, live Role Switcher, 10-module
              waffle launcher, Dark Mode, Notifications, and Reset Demo Data.
            </p>
          </div>

          <div className="rounded-xl bg-card border border-border/80 p-4 space-y-2 shadow-xs">
            <div className="size-8 rounded-lg bg-rose/15 text-rose flex items-center justify-center">
              <ShieldCheck className="size-4" />
            </div>
            <div className="text-xs font-extrabold uppercase tracking-wide text-foreground">
              {language === "bn" ? "লকড ডিজাইন টোকেন" : "Locked Design Tokens"}
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Root font-size locked to 14px, Inter + Hind Siliguri fallback, OKLCH light/dark
              tokens with official <code>--violet</code> and <code>--rose</code> variables.
            </p>
          </div>
        </div>
      </div>
      )}
    </AppShell>
  );
}
export default App;
