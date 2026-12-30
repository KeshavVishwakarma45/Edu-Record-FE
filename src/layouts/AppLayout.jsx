import { useState } from 'react';
import { Link as RouterLink, Outlet, useLocation } from 'react-router-dom';

import {
  AppBar,
  Avatar,
  Box,
  Chip,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Toolbar,
  Typography,
  Tooltip,
  useMediaQuery,
} from '@mui/material';

import { useTheme } from '@mui/material/styles';
import MenuIcon from '@mui/icons-material/Menu';

import { useAuth } from '@/hooks/useAuth';
import { appRoutes, canOpen } from '@/routes/routes';
import { PERMISSIONS } from '@/constants/permissions';

import GlobalStudentSearch from './GlobalStudentSearch';
import InstituteSwitcher from './InstituteSwitcher';
import UserMenu from './UserMenu';

const DRAWER_WIDTH = 238;
const COLLAPSED_DRAWER_WIDTH = 72;
const HEADER_HEIGHT = 64;
const BRAND_HEIGHT = 52;
const MOBILE_HEADER_HEIGHT = 100;

export default function AppLayout() {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const isLargeScreen = useMediaQuery(theme.breakpoints.up('lg'));

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);

  const auth = useAuth();
  const { pathname } = useLocation();

  const sidebarWidth = isDesktop
    ? sidebarExpanded
      ? DRAWER_WIDTH
      : COLLAPSED_DRAWER_WIDTH
    : DRAWER_WIDTH;

  const visible = appRoutes.filter((route) => route.menu && canOpen(route, auth));

  const mainItems = visible.filter((route) => !route.menu.admin);
  const adminItems = visible.filter((route) => route.menu.admin);

  const isActive = (path) => pathname === path || (path !== '/' && pathname.startsWith(`${path}/`));

  const renderItem = ({ path, menu }) => {
    const Icon = menu.icon;

    return (
      <Tooltip
        key={path}
        title={!sidebarExpanded && isDesktop ? menu.label : ''}
        placement="right"
        arrow
      >
        <ListItemButton
          component={RouterLink}
          to={path}
          selected={isActive(path)}
          onClick={() => setDrawerOpen(false)}
          sx={{
            mx: 1,
            mb: 0.5,
            minHeight: 44,
            px: sidebarExpanded || !isDesktop ? 1.5 : 0,
            justifyContent: sidebarExpanded || !isDesktop ? 'initial' : 'center',
            borderRadius: '10px',
            color: 'text.secondary',
            transition: 'background-color 150ms ease, color 150ms ease',

            '& .MuiListItemIcon-root': {
              minWidth: sidebarExpanded || !isDesktop ? 34 : 0,
              justifyContent: 'center',
              color: 'inherit',
              transition: 'color 150ms ease',
            },

            '& .MuiListItemText-primary': {
              fontSize: 13.5,
              fontWeight: 700,
              lineHeight: 1.4,
            },

            '&.Mui-selected': {
              bgcolor: 'secondary.light',
              color: 'primary.main',

              '&:hover': {
                bgcolor: 'secondary.light',
              },

              '& .MuiListItemIcon-root': {
                color: 'primary.main',
              },

              '& .MuiListItemText-primary': {
                fontWeight: 700,
              },
            },

            '&:hover': {
              bgcolor: 'action.hover',
              color: 'text.primary',
            },
          }}
        >
          <ListItemIcon>{Icon && <Icon fontSize="small" />}</ListItemIcon>

          {(sidebarExpanded || !isDesktop) && (
            <ListItemText
              primary={menu.label}
              slotProps={{
                primary: {
                  noWrap: true,
                },
              }}
            />
          )}

          {menu.comingSoon && (sidebarExpanded || !isDesktop) && (
            <Chip
              label="Soon"
              size="small"
              variant="outlined"
              sx={{
                ml: 0.5,
                height: 20,
                borderRadius: '999px',
                fontSize: 10,
                fontWeight: 700,
                color: 'text.secondary',
                borderColor: 'divider',
                flexShrink: 0,
              }}
            />
          )}
        </ListItemButton>
      </Tooltip>
    );
  };

  const sidebar = (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.paper',
      }}
    >
      {/* Brand / Sidebar Toggle */}
      <Box
        sx={{
          height: BRAND_HEIGHT,
          minHeight: BRAND_HEIGHT,
          display: 'flex',
          alignItems: 'center',
          justifyContent: sidebarExpanded || !isDesktop ? 'flex-start' : 'center',
          gap: 1.25,
          px: sidebarExpanded || !isDesktop ? 2 : 0,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Tooltip
          title={
            isDesktop ? (sidebarExpanded ? 'Collapse sidebar' : 'Expand sidebar') : 'EduRecords'
          }
          placement="right"
          arrow
        >
          <IconButton
            aria-label="Toggle sidebar"
            onClick={() => {
              if (isDesktop) {
                setSidebarExpanded((prev) => !prev);
              }
            }}
            sx={{
              p: 0,
              borderRadius: '10px',
              cursor: isDesktop ? 'pointer' : 'default',
            }}
          >
            <Avatar
              variant="rounded"
              sx={{
                width: 32,
                height: 32,
                bgcolor: 'primary.main',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: 17,
                borderRadius: '10px',
              }}
            >
              E
            </Avatar>
          </IconButton>
        </Tooltip>

        {(sidebarExpanded || !isDesktop) && (
          <Typography
            sx={{
              fontSize: 18,
              fontWeight: 700,
              color: 'text.primary',
              letterSpacing: '-0.4px',
              whiteSpace: 'nowrap',
            }}
          >
            EduRecords
          </Typography>
        )}
      </Box>

      {/* Navigation */}
      <Box
        sx={{
          flex: 1,
          overflowY: 'auto',
          overflowX: 'hidden',
          py: 1.5,
          '&::-webkit-scrollbar': {
            width: 5,
          },
          '&::-webkit-scrollbar-thumb': {
            bgcolor: 'divider',
            borderRadius: 5,
          },
        }}
      >
        <List component="nav" aria-label="Main navigation" disablePadding>
          {mainItems.map(renderItem)}

          {adminItems.length > 0 && (
            <>
              {(sidebarExpanded || !isDesktop) && (
                <ListSubheader
                  sx={{
                    bgcolor: 'transparent',
                    color: 'text.secondary',
                    fontSize: 10.5,
                    fontWeight: 700,
                    lineHeight: '36px',
                    letterSpacing: '0.8px',
                    mt: 1.5,
                    px: 2,
                  }}
                >
                  ADMINISTRATION
                </ListSubheader>
              )}

              {adminItems.map(renderItem)}
            </>
          )}
        </List>
      </Box>
    </Box>
  );

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: 'background.default',
      }}
    >
      {/* Header */}
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{
          left: {
            xs: 0,
            md: `${sidebarWidth}px`,
          },
          width: {
            xs: '100%',
            md: `calc(100% - ${sidebarWidth}px)`,
          },
          transition: 'left 200ms ease, width 200ms ease',
          zIndex: theme.zIndex.appBar,
          bgcolor: 'background.paper',
          color: 'text.primary',
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Toolbar
          sx={{
            height: HEADER_HEIGHT,
            minHeight: `${HEADER_HEIGHT}px !important`,
            px: {
              xs: 1,
              sm: 1.5,
              md: 3,
            },
            gap: {
              xs: 0.5,
              md: 2,
            },

            ...(isLargeScreen && {
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr) minmax(240px, 340px) auto',
              columnGap: 2,
              alignItems: 'center',
            }),
          }}
        >
          {!isDesktop && (
            <IconButton
              edge="start"
              aria-label="Open navigation menu"
              onClick={() => setDrawerOpen(true)}
              sx={{
                flexShrink: 0,
                color: 'text.primary',
                borderRadius: '10px',
              }}
            >
              <MenuIcon />
            </IconButton>
          )}

          {/* Institute selector */}
          <Box
            sx={{
              flex: {
                xs: 1,
                md: '0 1 38%',
              },
              width: isLargeScreen ? '100%' : undefined,
              minWidth: 0,
              maxWidth: isLargeScreen ? 'none' : { md: 570 },
            }}
          >
            <InstituteSwitcher />
          </Box>

          {/* Header Student Search */}
          {auth.can(PERMISSIONS.STUDENT_READ) && (
            <Box
              sx={{
                display: { xs: 'none', sm: 'block' },
                flex: { sm: '0 1 280px', md: '0 1 320px' },
                minWidth: 180,
                width: isLargeScreen ? '100%' : undefined,
              }}
            >
              <GlobalStudentSearch />
            </Box>
          )}

          {/* User menu */}
          <Box
            sx={{
              flexShrink: 0,
              ml: {
                xs: 'auto',
                sm: 0,
              },
              justifySelf: isLargeScreen ? 'end' : undefined,
            }}
          >
            <UserMenu />
          </Box>
        </Toolbar>
      </AppBar>

      {/* Sidebar */}
      <Box
        component="nav"
        aria-label="Primary navigation"
        sx={{
          width: {
            md: sidebarWidth,
          },
          flexShrink: {
            md: 0,
          },
          transition: 'width 200ms ease',
        }}
      >
        <Drawer
          variant={isDesktop ? 'permanent' : 'temporary'}
          open={isDesktop || drawerOpen}
          onClose={() => setDrawerOpen(false)}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            '& .MuiDrawer-paper': {
              width: sidebarWidth,
              boxSizing: 'border-box',
              bgcolor: 'background.paper',
              borderRight: 1,
              borderColor: 'divider',
              overflowX: 'hidden',
              transition: 'width 200ms ease',

              ...(isDesktop
                ? {
                    position: 'fixed',
                    top: 0,
                    height: '100vh',
                  }
                : {
                    top: 0,
                    height: '100%',
                  }),
            },
          }}
        >
          {sidebar}
        </Drawer>
      </Box>

      {/* Main content */}
      <Box
        component="main"
        sx={{
          ml: {
            xs: 0,
            md: `${sidebarWidth}px`,
          },
          transition: 'margin-left 200ms ease',
          pt: {
            xs: `${MOBILE_HEADER_HEIGHT}px`,
            sm: `${HEADER_HEIGHT}px`,
          },
          minHeight: '100vh',
          minWidth: 0,
          bgcolor: 'background.default',
        }}
      >
        <Box
          sx={{
            width: '100%',
            maxWidth: 1680,
            mx: 'auto',
            px: {
              xs: 2,
              sm: 3,
              lg: 4,
            },
            py: {
              xs: 2.5,
              sm: 3,
              lg: 3.5,
            },
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
