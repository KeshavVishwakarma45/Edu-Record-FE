import { Box, Button, Typography } from '@mui/material';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineOutlined';
import { getErrorMessage } from '@/utils/format';

export default function ErrorState({ error, onRetry }) {
  return (
    <Box
      role="alert"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        py: { xs: 4, sm: 5 },
        px: 2,
        minHeight: 180,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 56,
          height: 56,
          mb: 2,
          borderRadius: 3,
          bgcolor: 'error.light',
          color: 'error.main',
        }}
      >
        <ErrorOutlineIcon sx={{ fontSize: 28 }} aria-hidden="true" />
      </Box>

      <Typography
        component="h3"
        sx={{
          fontSize: 15,
          fontWeight: 600,
          lineHeight: 1.5,
          color: 'text.primary',
        }}
      >
        Could not load this
      </Typography>

      <Typography
        variant="body2"
        sx={{
          mt: 0.75,
          maxWidth: 380,
          lineHeight: 1.6,
          color: 'text.secondary',
        }}
      >
        {getErrorMessage(error)}
      </Typography>

      {onRetry && (
        <Button variant="outlined" onClick={onRetry} sx={{ mt: 2.5 }}>
          Retry
        </Button>
      )}
    </Box>
  );
}
