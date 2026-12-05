import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  MenuItem,
  Paper,
  Select,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';

const setupTabs = [
  'Institute',
  'Universities',
  'Courses',
  'Clearance departments',
  'TC number series',
  'Users',
];

const initialSeries = [
  {
    id: 'book',
    series: 'Book serial',
    shortCode: '—',
    courses: 'All courses',
    lastNumber: '1304',
    nextNumber: '1305',
    yearlyRestart: 'No',
    issued: 0,
  },
  {
    id: 'bba',
    series: 'Ref no.',
    shortCode: 'BBA',
    courses: 'BBA',
    lastNumber: '318',
    nextNumber: '319',
    yearlyRestart: 'No',
    issued: 0,
  },
  {
    id: 'bca',
    series: 'Ref no.',
    shortCode: 'BCA',
    courses: 'BCA',
    lastNumber: '212',
    nextNumber: '213',
    yearlyRestart: 'No',
    issued: 0,
  },
  {
    id: 'bcom',
    series: 'Ref no.',
    shortCode: 'B.Com',
    courses: 'B.Com',
    lastNumber: '495',
    nextNumber: '496',
    yearlyRestart: 'No',
    issued: 0,
  },
  {
    id: 'bsc',
    series: 'Ref no.',
    shortCode: 'B.Sc',
    courses: 'B.Sc Bio, B.Sc Micro',
    lastNumber: '[FROM BOOK]',
    nextNumber: 'Not set',
    yearlyRestart: 'No',
    issued: 0,
  },
];

const cardSx = {
  border: '1px solid #e7e9ef',
  borderRadius: '12px',
  boxShadow: 'none',
  backgroundColor: '#fff',
};

const headerCellSx = {
  fontSize: 11,
  fontWeight: 800,
  color: '#5f6675',
  textTransform: 'uppercase',
  whiteSpace: 'nowrap',
  py: 1.2,
};

const bodyCellSx = {
  fontSize: 13,
  color: '#202538',
  whiteSpace: 'nowrap',
  py: 1.3,
};

function SeriesEditDialog({ row, onClose, onSave }) {
  const [nextNumber, setNextNumber] = useState(
    row?.nextNumber === 'Not set' ? '' : row?.nextNumber || '',
  );
  const [yearlyRestart, setYearlyRestart] = useState(row?.yearlyRestart || 'No');

  const handleSave = () => {
    if (!nextNumber.trim() || !/^\d+$/.test(nextNumber.trim())) return;

    onSave({
      ...row,
      nextNumber: nextNumber.trim(),
      yearlyRestart,
    });
  };

  return (
    <Dialog open={Boolean(row)} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle sx={{ fontWeight: 800 }}>
        {row?.nextNumber === 'Not set' ? 'Set TC number series' : 'Edit TC number series'}
      </DialogTitle>

      <DialogContent>
        <Typography sx={{ color: '#687083', fontSize: 13, mb: 2 }}>
          {row?.series} · {row?.shortCode}
        </Typography>

        <Typography sx={{ fontSize: 12, fontWeight: 700, mb: 0.6 }}>Next number</Typography>

        <TextField
          fullWidth
          size="small"
          value={nextNumber}
          onChange={(event) => setNextNumber(event.target.value)}
          placeholder="Enter next number"
          inputProps={{ inputMode: 'numeric' }}
        />

        <Typography sx={{ fontSize: 12, fontWeight: 700, mt: 2, mb: 0.6 }}>
          Restarts yearly
        </Typography>

        <FormControl fullWidth size="small">
          <Select value={yearlyRestart} onChange={(event) => setYearlyRestart(event.target.value)}>
            <MenuItem value="No">No</MenuItem>
            <MenuItem value="Yes">Yes</MenuItem>
          </Select>
        </FormControl>

        <Alert severity="info" sx={{ mt: 2, fontSize: 12 }}>
          Set the next number to one more than the last number written in the paper book.
        </Alert>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>

        <Button
          variant="contained"
          onClick={handleSave}
          disabled={!nextNumber.trim() || !/^\d+$/.test(nextNumber.trim())}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function TCNumberSeriesTab() {
  const [rows, setRows] = useState(initialSeries);
  const [editingRow, setEditingRow] = useState(null);

  const handleSave = (updatedRow) => {
    setRows((current) => current.map((item) => (item.id === updatedRow.id ? updatedRow : item)));
    setEditingRow(null);
  };

  return (
    <>
      <Alert
        severity="info"
        variant="outlined"
        sx={{
          mb: 2.2,
          borderRadius: 2,
          borderColor: '#7397ed',
          color: '#202538',
          alignItems: 'center',
          '& .MuiAlert-icon': { color: '#343b49' },
          '& .MuiAlert-message': {
            fontSize: 13,
            lineHeight: 1.55,
          },
        }}
      >
        Set each “next number” to one more than the last number written in the paper book on the
        go-live day. Numbers are never reused or skipped. Courses with the same short code (B.Sc Bio
        and B.Sc Micro) share one Ref series.
      </Alert>

      <Paper sx={{ ...cardSx, overflow: 'hidden' }}>
        <Box
          sx={{
            px: 2.5,
            py: 1.7,
            display: 'flex',
            alignItems: { xs: 'flex-start', md: 'center' },
            justifyContent: 'space-between',
            gap: 1.5,
            flexWrap: 'wrap',
            borderBottom: '1px solid #e7e9ef',
          }}
        >
          <Box>
            <Typography sx={{ fontSize: 16, fontWeight: 800 }}>SSISM number series</Typography>

            <Typography sx={{ fontSize: 12.5, color: '#687083', mt: 0.3 }}>
              Example of the next TC: SSISM/TC/2026/B.Com/496 · serial 1305
            </Typography>
          </Box>

          <Chip
            label="Yearly restart: waiting for Society (Q1)"
            size="small"
            sx={{
              bgcolor: '#fff0e7',
              color: '#34313a',
              fontSize: 11,
              fontWeight: 750,
            }}
          />
        </Box>

        <Box sx={{ overflowX: 'auto' }}>
          <Table size="small" sx={{ minWidth: 940 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: '#fffaf5' }}>
                {[
                  'Series',
                  'Short code',
                  'Courses',
                  'Last in paper book',
                  'Next number',
                  'Restarts yearly',
                  'TCs issued',
                  '',
                ].map((heading, index) => (
                  <TableCell key={index} sx={headerCellSx}>
                    {heading}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell sx={{ ...bodyCellSx, fontWeight: 750 }}>{row.series}</TableCell>

                  <TableCell sx={bodyCellSx}>{row.shortCode}</TableCell>

                  <TableCell sx={bodyCellSx}>
                    {row.courses}
                    {row.id === 'bsc' && (
                      <Chip
                        label="shared"
                        size="small"
                        variant="outlined"
                        sx={{
                          height: 18,
                          ml: 0.5,
                          fontSize: 10,
                          fontWeight: 700,
                        }}
                      />
                    )}
                  </TableCell>

                  <TableCell sx={bodyCellSx}>{row.lastNumber}</TableCell>

                  <TableCell sx={{ ...bodyCellSx, fontWeight: 800 }}>{row.nextNumber}</TableCell>

                  <TableCell sx={bodyCellSx}>{row.yearlyRestart}</TableCell>

                  <TableCell sx={bodyCellSx}>{row.issued}</TableCell>

                  <TableCell sx={{ ...bodyCellSx, textAlign: 'right' }}>
                    <Button
                      size="small"
                      variant={row.nextNumber === 'Not set' ? 'contained' : 'outlined'}
                      onClick={() => setEditingRow(row)}
                      sx={{
                        minWidth: 58,
                        px: 1.7,
                        borderRadius: 5,
                        textTransform: 'none',
                        fontWeight: 750,
                        fontSize: 12,
                        ...(row.nextNumber === 'Not set'
                          ? {
                              bgcolor: '#3267df',
                              boxShadow: 'none',
                              '&:hover': {
                                bgcolor: '#2858c5',
                                boxShadow: 'none',
                              },
                            }
                          : {
                              color: '#202538',
                              borderColor: '#bfc5d0',
                            }),
                      }}
                    >
                      {row.nextNumber === 'Not set' ? 'Set' : 'Edit'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>

        <Box sx={{ px: 2.5, py: 1.4 }}>
          <Typography sx={{ color: '#687083', fontSize: 12.5 }}>
            A series cannot be edited once a TC has been issued from it; ask the project owner.
          </Typography>
        </Box>
      </Paper>

      <SeriesEditDialog
        key={editingRow?._id || editingRow?.id || 'new'}
        row={editingRow}
        onClose={() => setEditingRow(null)}
        onSave={handleSave}
      />
    </>
  );
}

export default function SetupPage() {
  const [activeTab, setActiveTab] = useState(4);

  return (
    <Box
      sx={{
        minHeight: '100%',
        bgcolor: '#fffaf5',
        px: { xs: 2, sm: 2.5, lg: 3.5 },
        pt: { xs: 2.5, md: 3.2 },
        pb: 4,
      }}
    >
      <Box sx={{ maxWidth: 1440, mx: 'auto' }}>
        <Typography
          sx={{
            fontSize: { xs: 24, md: 27 },
            lineHeight: 1.2,
            fontWeight: 850,
            letterSpacing: '-0.6px',
            color: '#111629',
          }}
        >
          Setup
        </Typography>

        <Typography
          sx={{
            mt: 0.55,
            mb: 2.1,
            fontSize: 13,
            color: '#687083',
            fontWeight: 500,
          }}
        >
          SSISM settings, managed by the SSISM Institute Admin. They do not affect SSEC.
        </Typography>

        <Box sx={{ borderBottom: '1px solid #e5e7ed', mb: 2.2 }}>
          <Tabs
            value={activeTab}
            onChange={(_, value) => setActiveTab(value)}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            sx={{
              minHeight: 44,
              '& .MuiTab-root': {
                minHeight: 44,
                minWidth: 'auto',
                px: { xs: 1.5, md: 2 },
                textTransform: 'none',
                fontSize: 13,
                fontWeight: 700,
                color: '#5f6675',
              },
              '& .Mui-selected': {
                color: '#3267df !important',
              },
              '& .MuiTabs-indicator': {
                height: 2,
                bgcolor: '#3267df',
              },
            }}
          >
            {setupTabs.map((label) => (
              <Tab key={label} label={label} />
            ))}
          </Tabs>
        </Box>

        {activeTab === 4 ? (
          <TCNumberSeriesTab />
        ) : (
          <Paper
            sx={{
              ...cardSx,
              p: 3,
            }}
          >
            <Typography sx={{ fontWeight: 750, color: '#202538' }}>
              {setupTabs[activeTab]}
            </Typography>

            <Typography sx={{ mt: 0.7, color: '#687083', fontSize: 13 }}>
              This tab is not part of the current TC number series screen yet.
            </Typography>
          </Paper>
        )}
      </Box>
    </Box>
  );
}
