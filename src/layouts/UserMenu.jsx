import { useState } from 'react';
import { Avatar, Box, Divider, ListItemIcon, Menu, MenuItem, Typography } from '@mui/material';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import { useAuth } from '@/hooks/useAuth';

// Displays the signed-in user and the role active in the selected institute.
export default function UserMenu() {
  const { user, currentRoleName, logout } = useAuth();
  const [anchor, setAnchor] = useState(null);

  const fullName = user?.name || 'User';

  const initials = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const closeMenu = () => setAnchor(null);

  const handleLogout = () => {
    closeMenu();
    logout();
  };

  return (
    <>
      <Box
        component="button"
        type="button"
        aria-label="Open account menu"
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          minWidth: 0,
          p: 0.75,
          border: 0,
          borderRadius: 3,
          bgcolor: 'transparent',
          color: 'text.primary',
          cursor: 'pointer',
          font: 'inherit',
          textAlign: 'left',
          transition: 'background-color 150ms ease',
          '&:hover': {
            bgcolor: 'action.hover',
          },
          '&:focus-visible': {
            outline: '2px solid',
            outlineColor: 'primary.main',
            outlineOffset: 2,
          },
        }}
      >
        <Avatar
          sx={{
            width: 36,
            height: 36,
            bgcolor: 'secondary.light',
            color: 'primary.dark',
            fontSize: 14,
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          {initials}
        </Avatar>

        <Box
          sx={{
            display: { xs: 'none', sm: 'block' },
            minWidth: 0,
            maxWidth: 180,
          }}
        >
          <Typography
            noWrap
            sx={{
              fontSize: 13,
              fontWeight: 700,
              lineHeight: 1.4,
              color: 'text.primary',
            }}
          >
            {fullName}
          </Typography>

          <Typography
            noWrap
            sx={{
              fontSize: 11,
              lineHeight: 1.4,
              color: 'text.secondary',
            }}
          >
            {currentRoleName || 'No role'}
          </Typography>
        </Box>

        <ExpandMoreRoundedIcon
          sx={{
            display: { xs: 'none', sm: 'block' },
            fontSize: 20,
            color: 'text.secondary',
          }}
        />
      </Box>

      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={closeMenu}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        PaperProps={{
          elevation: 0,
          sx: {
            mt: 1,
            minWidth: 240,
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 3,
            boxShadow: '0 8px 28px rgba(11, 15, 29, 0.10)',
            overflow: 'hidden',
          },
        }}
        MenuListProps={{
          sx: {
            p: 0.75,
          },
        }}
      >
        <Box sx={{ px: 1.5, py: 1.25 }}>
          <Typography
            noWrap
            sx={{
              fontSize: 14,
              fontWeight: 700,
              color: 'text.primary',
            }}
          >
            {fullName}
          </Typography>

          <Typography
            sx={{
              mt: 0.25,
              fontSize: 12,
              color: 'text.secondary',
            }}
          >
            {currentRoleName || 'No role'}
          </Typography>

          {user?.email && (
            <Typography
              noWrap
              sx={{
                mt: 0.5,
                fontSize: 12,
                color: 'text.secondary',
              }}
            >
              {user.email}
            </Typography>
          )}
        </Box>

        <Divider sx={{ my: 0.75 }} />

        <MenuItem
          onClick={handleLogout}
          sx={{
            minHeight: 40,
            mx: 0.5,
            px: 1.25,
            borderRadius: 2,
            fontSize: 13,
            fontWeight: 600,
            color: 'error.main',
            '&:hover': {
              bgcolor: 'error.light',
            },
          }}
        >
          <ListItemIcon sx={{ minWidth: 34, color: 'inherit' }}>
            <LogoutOutlinedIcon fontSize="small" />
          </ListItemIcon>
          Log out
        </MenuItem>
      </Menu>
    </>
  );
}
