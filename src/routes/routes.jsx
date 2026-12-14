import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';
import MoveToInboxOutlinedIcon from '@mui/icons-material/MoveToInboxOutlined';
import HandshakeOutlinedIcon from '@mui/icons-material/HandshakeOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import ApprovalOutlinedIcon from '@mui/icons-material/ApprovalOutlined';
import HubOutlinedIcon from '@mui/icons-material/HubOutlined';
import BallotOutlinedIcon from '@mui/icons-material/BallotOutlined';

import { PERMISSIONS } from '@/constants/permissions';

import DashboardPage from '@/pages/dashboard/DashboardPage';
import CoursesPage from '@/pages/courses/CoursesPage';
import UsersPage from '@/pages/admin/UsersPage';
import RolesPage from '@/pages/admin/RolesPage';
import OrganisationPage from '@/pages/admin/OrganisationPage';
import StudentPage from '@/pages/students/StudentsPage';
import StudentProfilePage from '@/pages/students/StudentProfilePage';
import InwardBatchesPage from '@/pages/inward/InwardBatchesPage';
import HandoverPage from '@/pages/handover/HandoverPage';
import ClearancePage from '@/pages/clearance/ClearancePage';
import TCsPage from '@/pages/tc/TCsPage';
import ReportsPage from '@/pages/reports/ReportsPage';
import ResultsPage from '@/pages/results/ResultsPage';
import RoleSetupTab from '@/pages/admin/organisation/RolesSetupTab';
import SetupPage from '@/pages/setup/SetupPage';
import ApprovalsPage from '@/pages/tc/ApprovalsPage';
import NewTCApplicationPage from '@/pages/tc/NewTCApplicationPage';

// Every page of the app is listed here, once.
// The sidebar menu is built from this same list.

export const appRoutes = [
  {
    path: '/',
    element: <DashboardPage />,
    menu: {
      label: 'Dashboard',
      icon: DashboardOutlinedIcon,
    },
  },
  {
    path: '/courses',
    element: <CoursesPage />,
    permission: PERMISSIONS.COURSE_READ,
    menu: {
      label: 'Courses',
      icon: MenuBookOutlinedIcon,
    },
  },
  {
    // Opens the courses page with the Add Course dialog.
    path: '/courses/new',
    element: <CoursesPage startWithAddDialog />,
    permission: PERMISSIONS.COURSE_WRITE,
  },
  {
    path: '/students',
    element: <StudentPage />,
    permission: PERMISSIONS.STUDENT_READ,
    menu: {
      label: 'Students',
      icon: PeopleOutlinedIcon,
    },
  },
  {
    path: '/students/:id',
    element: <StudentProfilePage />,
    permission: PERMISSIONS.STUDENT_READ,
  },
  {
    path: '/inward',
    element: <InwardBatchesPage />,
    permission: PERMISSIONS.INWARD_READ,
    menu: {
      label: 'Inward',
      icon: MoveToInboxOutlinedIcon,
    },
  },
  {
    path: '/handover',
    element: <HandoverPage />,
    permission: PERMISSIONS.HANDOVER_VIEW,
    menu: {
      label: 'Hand-over',
      icon: HandshakeOutlinedIcon,
    },
  },
  {
    path: '/clearance',
    element: <ClearancePage />,
    permission: PERMISSIONS.CLEARANCE_VIEW,
    menu: {
      label: 'Clearance',
      icon: FactCheckOutlinedIcon,
    },
  },
  {
    path: '/tc',
    element: <TCsPage />,
    permission: PERMISSIONS.TC_READ,
    menu: {
      label: 'TC',
      icon: DescriptionOutlinedIcon,
    },
  },
  {
    path: '/tc/approvals',
    element: <ApprovalsPage />,
    permission: PERMISSIONS.TC_APPROVE,
    menu: {
      label: 'Approvals',
      icon: ApprovalOutlinedIcon,
      admin: false,
    },
  },
  {
    path: '/tc/applications/new',
    element: <NewTCApplicationPage />,
    permission: PERMISSIONS.TC_APPLY,
    menu: {
      label: 'Applications',
      icon: DescriptionOutlinedIcon,
      admin: false,
    },
  },
  {
    path: '/reports',
    element: <ReportsPage />,
    permission: PERMISSIONS.REPORT_VIEW,
    menu: {
      label: 'Reports',
      icon: AssessmentOutlinedIcon,
    },
  },
  {
    path: '/results',
    element: <ResultsPage />,
    permission: PERMISSIONS.STUDENT_READ,
    menu: {
      label: 'Results',
      icon: BallotOutlinedIcon,
    },
  },
  {
    path: '/setup',
    element: <SetupPage />,
    permission: PERMISSIONS.SETUP_VIEW,
    menu: {
      label: 'Setup',
      icon: SettingsOutlinedIcon,
      admin: true,
    },
  },
  // Administration
  {
    path: '/admin/users',
    element: <UsersPage />,
    permission: PERMISSIONS.USERS_MANAGE,
    menu: {
      label: 'Users',
      icon: ManageAccountsOutlinedIcon,
      admin: true,
    },
  },
  {
    path: '/admin/roles',
    element: <RolesPage />,
    permission: PERMISSIONS.ROLES_MANAGE,
    menu: {
      label: 'Roles',
      icon: AdminPanelSettingsOutlinedIcon,
      admin: true,
    },
  },
  {
    path: '/admin/organisation',
    element: <OrganisationPage />,
    superAdminOnly: true,
    menu: {
      label: 'Organisation',
      icon: AccountTreeOutlinedIcon,
      admin: true,
    },
  },
  {
    path: '/admin/role-setup',
    element: <RoleSetupTab />,
    superAdminOnly: true,
    menu: {
      label: 'Units',
      icon: HubOutlinedIcon,
      admin: true,
    },
  },
];

// May this user open this route in the selected institute?
// Used by the menu and ProtectedRoute.
export function canOpen(route, { can, isSuperAdmin }) {
  if (route.superAdminOnly) {
    return isSuperAdmin;
  }

  return !route.permission || can(route.permission);
}
