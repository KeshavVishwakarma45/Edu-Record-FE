import { Box, Paper, Typography, Chip, Stack, Divider } from '@mui/material';

import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';

const mockHistory = [
  {
    id: 1,
    title: 'Student Admission',
    description: 'Student admission completed successfully.',
    date: '10/07/2026',
    category: 'Admission',
  },
  {
    id: 2,
    title: 'Documents Submitted',
    description: '10th and 12th marksheets submitted.',
    date: '12/07/2026',
    category: 'Documents',
  },
  {
    id: 3,
    title: 'Course Assigned',
    description: 'Bachelor of Computer Applications assigned.',
    date: '15/07/2026',
    category: 'Academic',
  },
  {
    id: 4,
    title: 'Semester 1 Result',
    description: 'Semester 1 result recorded: 78%.',
    date: '15/06/2027',
    category: 'Results',
  },
];

const StudentHistoryTab = () => {
  return (
    <Box sx={{ width: '100%' }}>
      {/* Page Header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h6" fontWeight={600}>
          Student History
        </Typography>

        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          View the timeline of important student activities and records.
        </Typography>
      </Box>

      {/* History Timeline */}
      <Stack spacing={2}>
        {mockHistory.map((item, index) => (
          <Paper
            key={item.id}
            variant="outlined"
            sx={{
              p: { xs: 2, sm: 2.5 },
              borderRadius: 3,
              borderColor: 'divider',
              transition: 'border-color 0.2s ease',
              '&:hover': {
                borderColor: 'primary.light',
              },
            }}
          >
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: '40px minmax(0, 1fr)',
                gap: 2,
                alignItems: 'start',
              }}
            >
              {/* History Icon */}
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: 2,
                  bgcolor: 'action.hover',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <HistoryOutlinedIcon
                  sx={{
                    fontSize: 21,
                    color: 'text.secondary',
                  }}
                />
              </Box>

              {/* History Details */}
              <Box sx={{ minWidth: 0 }}>
                <Box
                  sx={{
                    width: '100%',
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 1fr) auto' },
                    alignItems: { xs: 'start', sm: 'center' },
                    gap: 1,
                  }}
                >
                  <Typography
                    variant="subtitle1"
                    fontWeight={600}
                    sx={{ overflowWrap: 'anywhere' }}
                  >
                    {item.title}
                  </Typography>

                  <Box
                    sx={{
                      justifySelf: { xs: 'start', sm: 'end' },
                    }}
                  >
                    <Chip
                      label={item.category}
                      size="small"
                      variant="outlined"
                      sx={{
                        borderRadius: 5,
                        fontWeight: 600,
                      }}
                    />
                  </Box>
                </Box>

                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{
                    mt: 1,
                    lineHeight: 1.6,
                  }}
                >
                  {item.description}
                </Typography>

                <Divider sx={{ my: 1.5 }} />

                <Typography variant="caption" color="text.secondary" fontWeight={500}>
                  Date: {item.date}
                </Typography>
              </Box>
            </Box>

            {index !== mockHistory.length - 1 && <Divider sx={{ mt: 2, display: 'none' }} />}
          </Paper>
        ))}
      </Stack>
    </Box>
  );
};

export default StudentHistoryTab;
