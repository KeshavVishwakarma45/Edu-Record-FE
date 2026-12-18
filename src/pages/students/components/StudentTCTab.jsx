import { Alert, Box, Paper, Stack, Typography } from '@mui/material';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

const StudentTCTab = () => {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: { xs: 2, sm: 3 },
        borderRadius: 3,
        borderColor: '#E6E8EC',
        bgcolor: '#FFFFFF',
      }}
    >
      <Stack spacing={2.5}>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Box
            sx={{
              width: 42,
              height: 42,
              borderRadius: 2,
              display: 'grid',
              placeItems: 'center',
              bgcolor: '#EFF2FD',
              color: '#3662E3',
              flexShrink: 0,
            }}
          >
            <DescriptionOutlinedIcon />
          </Box>

          <Box>
            <Typography variant="h6" sx={{ fontSize: 18, fontWeight: 700, color: '#0B0F1D' }}>
              Transfer Certificate
            </Typography>
            <Typography variant="body2" sx={{ color: '#4D5562', mt: 0.25 }}>
              View the student&apos;s transfer certificate record.
            </Typography>
          </Box>
        </Stack>

        <Alert
          severity="info"
          icon={<InfoOutlinedIcon fontSize="inherit" />}
          sx={{
            borderRadius: 2,
            border: '1px solid #D9E3FC',
            bgcolor: '#F5F7FE',
            color: '#2741AE',
            alignItems: 'center',
            '& .MuiAlert-icon': {
              color: '#3662E3',
            },
          }}
        >
          No Transfer Certificate record is available for this student yet.
        </Alert>
      </Stack>
    </Paper>
  );
};

export default StudentTCTab;
