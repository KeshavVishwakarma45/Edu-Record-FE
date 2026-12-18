import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Paper, Typography } from '@mui/material';
import SearchOffOutlinedIcon from '@mui/icons-material/SearchOffOutlined';

export default function NotFoundPage() {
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
          boxShadow: 'none',
          textAlign: 'center',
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
            bgcolor: 'primary.light',
            color: 'primary.main',
          }}
        >
          <SearchOffOutlinedIcon sx={{ fontSize: 32 }} aria-hidden="true" />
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
          ERROR 404
        </Typography>

        <Typography
          component="h1"
          sx={{
            fontSize: { xs: 22, sm: 24 },
            fontWeight: 700,
            color: 'text.primary',
          }}
        >
          Page not found
        </Typography>

        <Typography
          variant="body2"
          sx={{
            mt: 1.5,
            lineHeight: 1.7,
            color: 'text.secondary',
          }}
        >
          There is no page at this address. Check the link or use the menu to find what you need.
        </Typography>

        <Button component={RouterLink} to="/" variant="contained" sx={{ mt: 3 }}>
          Go to dashboard
        </Button>
      </Paper>
    </Box>
  );
}
