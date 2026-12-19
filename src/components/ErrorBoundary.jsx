import { useEffect } from 'react';
import { useRouteError } from 'react-router-dom';
import { Box, Button, Paper, Typography } from '@mui/material';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';

export default function ErrorBoundary() {
  const error = useRouteError();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Box
      role="alert"
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: 2,
        py: 5,
        bgcolor: 'background.default',
      }}
    >
      <Paper
        variant="outlined"
        sx={{
          width: '100%',
          maxWidth: 480,
          p: { xs: 3, sm: 5 },
          borderRadius: 3,
          textAlign: 'center',
          boxShadow: 'none',
        }}
      >
        <Box
          sx={{
            width: 72,
            height: 72,
            mx: 'auto',
            mb: 3,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 3,
            bgcolor: 'error.light',
            color: 'error.main',
          }}
        >
          <ErrorOutlineRoundedIcon sx={{ fontSize: 38 }} />
        </Box>

        <Typography
          variant="overline"
          sx={{
            color: 'error.main',
            fontWeight: 700,
            letterSpacing: 1.5,
          }}
        >
          UNEXPECTED ERROR
        </Typography>

        <Typography
          component="h1"
          sx={{
            mt: 1,
            fontSize: { xs: 22, sm: 26 },
            fontWeight: 700,
            color: 'text.primary',
          }}
        >
          Something went wrong
        </Typography>

        <Typography
          sx={{
            mt: 1.5,
            mb: 3,
            color: 'text.secondary',
            fontSize: 14,
            lineHeight: 1.7,
          }}
        >
          The page encountered an unexpected problem. Please reload the application to try again. If
          the issue continues, contact your administrator.
        </Typography>

        <Button variant="contained" size="large" onClick={() => window.location.reload()}>
          Reload application
        </Button>
      </Paper>
    </Box>
  );
}
