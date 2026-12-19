import { Box, MenuItem, Select, Typography } from '@mui/material';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import { useAuth } from '@/hooks/useAuth';
import InstituteBadge from '@/components/InstituteBadge';
import { ALL_INSTITUTES } from '@/api/client';

// Shows the selected institute and only the institutes the signed-in user can access.
// Changing this value updates AuthContext and the X-Institute-Id used by API requests.
export default function InstituteSwitcher() {
  const { institutes, selectedInstitute, selectInstitute } = useAuth();

  if (!selectedInstitute) return null;

  return (
    <Select
      value={selectedInstitute.id}
      onChange={(event) => selectInstitute(event.target.value)}
      displayEmpty
      fullWidth
      IconComponent={ExpandMoreRoundedIcon}
      inputProps={{ 'aria-label': 'Select institute' }}
      renderValue={() => (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
            minWidth: 0,
          }}
        >
          <InstituteBadge shortCode={selectedInstitute.shortCode} />

          <Typography
            sx={{
              minWidth: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              fontSize: { xs: 12, sm: 13, md: 14 },
              fontWeight: 600,
              color: 'text.primary',
            }}
          >
            {selectedInstitute.name}
          </Typography>
        </Box>
      )}
      MenuProps={{
        PaperProps: {
          sx: {
            mt: 0.75,
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
            boxShadow: '0 8px 28px rgba(11, 15, 29, 0.12)',
            maxHeight: 360,
            '& .MuiMenuItem-root': {
              py: 1.25,
              px: 1.5,
              whiteSpace: 'normal',
              '&.Mui-selected': {
                backgroundColor: 'action.selected',
              },
              '&.Mui-selected:hover': {
                backgroundColor: 'action.hover',
              },
            },
          },
        },
      }}
      sx={{
        height: { xs: 44, sm: 40 },
        borderRadius: '10px',
        bgcolor: 'background.paper',
        '& .MuiSelect-select': {
          display: 'flex',
          alignItems: 'center',
          minWidth: 0,
          py: 0.5,
          pl: 1.25,
          pr: '34px !important',
        },
        '& .MuiOutlinedInput-notchedOutline': {
          borderColor: 'divider',
          borderWidth: 1,
        },
        '&:hover .MuiOutlinedInput-notchedOutline': {
          borderColor: 'text.secondary',
        },
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
          borderColor: 'primary.main',
          borderWidth: 1.5,
        },
      }}
    >
      {institutes.map((institute) => (
        <MenuItem key={institute.id} value={institute.id}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              minWidth: 0,
              width: '100%',
            }}
          >
            <InstituteBadge shortCode={institute.shortCode} />

            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography
                sx={{
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  color: 'text.primary',
                  overflowWrap: 'anywhere',
                }}
              >
                {institute.name}
              </Typography>

              {institute.unit && (
                <Typography color="text.secondary" sx={{ fontSize: '0.75rem', mt: 0.25 }}>
                  {institute.unit.name} {'\u00B7'} {institute.roleName}
                </Typography>
              )}

              {institute.id === ALL_INSTITUTES && (
                <Typography color="text.secondary" sx={{ fontSize: '0.75rem', mt: 0.25 }}>
                  Every institute together
                </Typography>
              )}
            </Box>
          </Box>
        </MenuItem>
      ))}
    </Select>
  );
}
