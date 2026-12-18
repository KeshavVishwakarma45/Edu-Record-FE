import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Paper, Typography } from '@mui/material';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import { useAuth } from '@/hooks/useAuth';

export default function ForbiddenPage() {
  const { currentRoleName, selectedInstitute } = useAuth();

  return (
    <Box
      sx={{
        minHeight: '65vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: 2,
        py: 5,
      }}
    >
      <Paper
        variant="outlined"
        sx={{
          width: '100%',
          maxWidth: 480,
          p: { xs: 3, sm: 4 },
          borderRadius: 3,
          textAlign: 'center',
          boxShadow: 'none',
        }}
      >
        <Box
          sx={{
            width: 64,
            height: 64,
            mx: 'auto',
            mb: 2.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 3,
            bgcolor: '#FBEEE4',
            color: '#E5622D',
          }}
        >
          <BlockOutlinedIcon sx={{ fontSize: 32 }} aria-hidden="true" />
        </Box>

        <Typography
          component="p"
          sx={{
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: 1,
            color: 'text.secondary',
            mb: 1,
          }}
        >
          ERROR 403
        </Typography>

        <Typography
          component="h1"
          sx={{
            fontSize: { xs: 22, sm: 24 },
            fontWeight: 700,
            color: 'text.primary',
          }}
        >
          Access restricted
        </Typography>

        <Typography
          variant="body2"
          sx={{
            mt: 1.5,
            lineHeight: 1.7,
            color: 'text.secondary',
          }}
        >
          As {currentRoleName ?? 'a user without a role'}
          {selectedInstitute ? ` in ${selectedInstitute.shortCode}` : ''}, you cannot open this
          page.
        </Typography>

        <Typography
          variant="body2"
          sx={{
            mt: 1,
            color: 'text.secondary',
          }}
        >
          If you believe you should have access, contact your administrator.
        </Typography>

        <Button component={RouterLink} to="/" variant="contained" sx={{ mt: 3 }}>
          Go to dashboard
        </Button>
      </Paper>
    </Box>
  );
}
