import { Box, CircularProgress, Paper, Typography } from '@mui/material';

// Full-screen loading state while the app checks authentication or route access.
export default function LoadingScreen() {
  return (
    <Box
      role="status"
      aria-live="polite"
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        px: 2,
        bgcolor: 'background.default',
      }}
    >
      <Paper
        elevation={0}
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
          width: '100%',
          maxWidth: 300,
          py: 4,
          px: 3,
          bgcolor: 'transparent',
        }}
      >
        <Box
          sx={{
            width: 64,
            height: 64,
            display: 'grid',
            placeItems: 'center',
            borderRadius: 3,
            bgcolor: 'secondary.light',
          }}
        >
          <CircularProgress size={30} thickness={4} color="primary" aria-label="Loading" />
        </Box>

        <Box sx={{ textAlign: 'center' }}>
          <Typography
            sx={{
              fontSize: 16,
              fontWeight: 700,
              color: 'text.primary',
            }}
          >
            EduRecords
          </Typography>

          <Typography
            sx={{
              mt: 0.5,
              fontSize: 13,
              color: 'text.secondary',
            }}
          >
            Loading your workspace…
          </Typography>
        </Box>
      </Paper>
    </Box>
  );
}
