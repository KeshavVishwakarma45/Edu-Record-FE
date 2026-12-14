import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  Grid,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import { studentsApi } from '@/api/students';
import { clearanceApi } from '@/api/clearance';

const initialForm = {
  lastClassAttended: '',
  leavingReason: 'Course completed',
  documentsEnclosed: {
    tenthMarksheet: false,
    twelfthMarksheet: false,
    yearSemesterMarksheets: false,
  },
  declarations: {
    feesPaid: false,
    duesCleared: false,
    booksReturned: false,
  },
};

export default function NewTCApplicationPage() {
  const [search, setSearch] = useState('');
  const [students, setStudents] = useState([]);
  const [student, setStudent] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const requestId = useRef(0);

  const hasMinimumSearchLength = search.trim().length >= 2;

  useEffect(() => {
    const id = ++requestId.current;
    let active = true;

    if (!hasMinimumSearchLength) {
      return () => {
        active = false;
      };
    }

    const timer = setTimeout(async () => {
      try {
        setLoadingStudents(true);

        const result = await studentsApi.list({
          page: 1,
          limit: 20,
          search: search.trim(),
        });

        if (!active || id !== requestId.current) return;

        setStudents(result?.rows ?? []);
      } catch (err) {
        if (active && id === requestId.current) {
          setError(err?.message || 'Student search failed.');
          setStudents([]);
        }
      } finally {
        if (active && id === requestId.current) {
          setLoadingStudents(false);
        }
      }
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, hasMinimumSearchLength]);

  const updateDocument = (key, value) => {
    setForm((old) => ({
      ...old,
      documentsEnclosed: {
        ...old.documentsEnclosed,
        [key]: value,
      },
    }));
  };

  const updateDeclaration = (key, value) => {
    setForm((old) => ({
      ...old,
      declarations: {
        ...old.declarations,
        [key]: value,
      },
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!student?._id) {
      setError('Please select a student.');
      return;
    }

    if (!form.lastClassAttended.trim()) {
      setError('Last class attended is required.');
      return;
    }

    if (!form.leavingReason.trim()) {
      setError('Reason for leaving is required.');
      return;
    }

    const payload = {
      studentId: student._id,
      lastClassAttended: form.lastClassAttended.trim(),
      leavingReason: form.leavingReason.trim(),
      documentsEnclosed: form.documentsEnclosed,
      declarations: form.declarations,
    };

    try {
      setSaving(true);

      const result = await clearanceApi.createApplication(payload);

      setSuccess(
        `Clearance application created successfully. ${
          result?.clearanceItems?.length ?? 0
        } department entries created.`,
      );

      setStudent(null);
      setSearch('');
      setStudents([]);
      setForm(initialForm);
    } catch (err) {
      setError(
        err?.response?.data?.error?.message ||
          err?.message ||
          'Unable to create clearance application.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        pb: 4,
      }}
    >
      <Typography variant="h5" fontWeight={800} mb={1}>
        New TC Application
      </Typography>

      <Typography color="text.secondary" mb={3}>
        Select a student and submit the application for department clearance.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      <Box component="form" onSubmit={handleSubmit} noValidate sx={{ width: '100%', minWidth: 0 }}>
        <Stack spacing={2} sx={{ width: '100%', minWidth: 0 }}>
          {/* Student Section */}
          <Card variant="outlined" sx={{ width: '100%', minWidth: 0 }}>
            <CardContent sx={{ minWidth: 0 }}>
              <Typography fontWeight={700} mb={2}>
                Student
              </Typography>

              <Typography
                variant="body2"
                fontWeight={600}
                sx={{
                  mb: 1,
                  color: 'text.primary',
                }}
              >
                Search student *
              </Typography>

              <Autocomplete
                fullWidth
                options={hasMinimumSearchLength ? students : []}
                value={student}
                loading={hasMinimumSearchLength && loadingStudents}
                inputValue={search}
                onInputChange={(_, value) => {
                  setSearch(value);
                }}
                onChange={(_, value) => {
                  setStudent(value);
                  setError('');
                }}
                getOptionLabel={(option) =>
                  `${option.name || ''} · ${option.scholarNo || option.rollNo || ''}`
                }
                isOptionEqualToValue={(option, value) => option._id === value._id}
                noOptionsText={
                  !hasMinimumSearchLength ? 'Enter at least 2 characters' : 'No students found'
                }
                slotProps={{
                  popper: {
                    sx: {
                      zIndex: (theme) => theme.zIndex.modal + 1,
                    },
                  },
                  paper: {
                    sx: {
                      mt: 0.5,
                      boxShadow: 4,
                      borderRadius: 1.5,
                    },
                  },
                }}
                sx={{
                  width: '100%',
                  minWidth: 0,
                  '& .MuiAutocomplete-inputRoot': {
                    minWidth: 0,
                  },
                }}
                renderInput={(params) => {
                  const inputProps = params.slotProps?.input ?? params.InputProps ?? {};

                  return (
                    <TextField
                      {...params}
                      fullWidth
                      placeholder="Name, scholar number or roll number"
                      slotProps={{
                        ...params.slotProps,
                        input: {
                          ...inputProps,
                          endAdornment: (
                            <>
                              {loadingStudents && hasMinimumSearchLength ? (
                                <CircularProgress size={18} />
                              ) : null}
                              {inputProps.endAdornment}
                            </>
                          ),
                        },
                      }}
                    />
                  );
                }}
              />

              {student && (
                <Box mt={2}>
                  <Typography fontWeight={700}>{student.name}</Typography>

                  <Typography variant="body2" color="text.secondary">
                    Scholar No.: {student.scholarNo || '—'} · Roll No.: {student.rollNo || '—'}
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>

          {/* Leaving Details */}
          <Card variant="outlined" sx={{ width: '100%', minWidth: 0 }}>
            <CardContent sx={{ minWidth: 0 }}>
              <Typography fontWeight={700} mb={2}>
                Leaving Details
              </Typography>

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
                  <Typography
                    variant="body2"
                    fontWeight={600}
                    sx={{ mb: 1, color: 'text.primary' }}
                  >
                    Last class attended *
                  </Typography>

                  <TextField
                    fullWidth
                    required
                    placeholder="Enter last class attended"
                    value={form.lastClassAttended}
                    onChange={(event) =>
                      setForm((old) => ({
                        ...old,
                        lastClassAttended: event.target.value,
                      }))
                    }
                    slotProps={{
                      htmlInput: {
                        maxLength: 100,
                      },
                    }}
                  />
                </Grid>

                <Grid size={{ xs: 12, md: 6 }} sx={{ minWidth: 0 }}>
                  <TextField
                    fullWidth
                    select
                    label="Reason for leaving"
                    value={form.leavingReason}
                    onChange={(event) =>
                      setForm((old) => ({
                        ...old,
                        leavingReason: event.target.value,
                      }))
                    }
                  >
                    <MenuItem value="Course completed">Course completed</MenuItem>
                    <MenuItem value="Higher studies">Higher studies</MenuItem>
                    <MenuItem value="Personal reasons">Personal reasons</MenuItem>
                    <MenuItem value="Transfer to another college">
                      Transfer to another college
                    </MenuItem>
                    <MenuItem value="Other">Other</MenuItem>
                  </TextField>
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* Documents Enclosed */}
          <Card variant="outlined" sx={{ width: '100%', minWidth: 0 }}>
            <CardContent sx={{ minWidth: 0 }}>
              <Typography fontWeight={700} mb={1}>
                Documents Enclosed
              </Typography>

              <Stack spacing={0.5}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.documentsEnclosed.tenthMarksheet}
                      onChange={(event) => updateDocument('tenthMarksheet', event.target.checked)}
                    />
                  }
                  label="10th marksheet"
                />

                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.documentsEnclosed.twelfthMarksheet}
                      onChange={(event) => updateDocument('twelfthMarksheet', event.target.checked)}
                    />
                  }
                  label="12th marksheet"
                />

                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.documentsEnclosed.yearSemesterMarksheets}
                      onChange={(event) =>
                        updateDocument('yearSemesterMarksheets', event.target.checked)
                      }
                    />
                  }
                  label="Year / Semester marksheets"
                />
              </Stack>
            </CardContent>
          </Card>

          {/* Student Declarations */}
          <Card variant="outlined" sx={{ width: '100%', minWidth: 0 }}>
            <CardContent sx={{ minWidth: 0 }}>
              <Typography fontWeight={700} mb={1}>
                Student Declarations
              </Typography>

              <Stack spacing={0.5}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.declarations.feesPaid}
                      onChange={(event) => updateDeclaration('feesPaid', event.target.checked)}
                    />
                  }
                  label="Fees paid"
                />

                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.declarations.duesCleared}
                      onChange={(event) => updateDeclaration('duesCleared', event.target.checked)}
                    />
                  }
                  label="Dues cleared"
                />

                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.declarations.booksReturned}
                      onChange={(event) => updateDeclaration('booksReturned', event.target.checked)}
                    />
                  }
                  label="Library books returned"
                />
              </Stack>
            </CardContent>
          </Card>

          {/* Submit Button */}
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'flex-end',
              width: '100%',
            }}
          >
            <Button type="submit" variant="contained" disabled={saving || !student}>
              {saving ? (
                <CircularProgress size={20} color="inherit" />
              ) : (
                'Create Clearance Application'
              )}
            </Button>
          </Box>
        </Stack>
      </Box>
    </Box>
  );
}
