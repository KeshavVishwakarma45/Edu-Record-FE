import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  CircularProgress,
  Divider,
  FormControlLabel,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import { studentsApi } from '@/api/students';
import { clearanceApi } from '@/api/clearance';
import { useAuth } from '@/hooks/useAuth';
import PageHeader from '@/components/PageHeader';

const LEAVING_REASON_OPTIONS = [
  'Admission to another college or university',
  'Higher studies / course completion',
  'Change of stream or major',
  'Family relocation or job transfer',
  'Financial reasons',
  'Health or medical issues',
  'Campus fit or academics',
  'Dropping out or pausing studies',
  'Hostel or scholarship/seat rules',
  'Other',
];

const COURSE_COMPLETION_OPTIONS = [
  { value: 'COURSE_COMPLETED', label: 'Course Completed' },
  { value: 'COURSE_INCOMPLETED', label: 'Course Incompleted' },
];

const getAcademicYearOptions = (batch) => {
  const currentYear = new Date().getFullYear();
  const years = new Set();
  for (let y = currentYear - 4; y <= currentYear + 1; y += 1) {
    years.add(`${y}-${y + 1}`);
  }
  if (batch && /^\d{4}-\d{2,4}$/.test(String(batch).trim())) {
    years.add(String(batch).trim());
  }
  return [...years].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
};

const defaultLeavingYear = () => {
  const currentYear = new Date().getFullYear();
  return `${currentYear}-${currentYear + 1}`;
};

const initialForm = {
  leavingYear: defaultLeavingYear(),
  courseCompletionStatus: '',
  leavingReason: '',
  leavingReasonOther: '',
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

const sectionCardSx = {
  height: '100%',
  minWidth: 0,
  borderRadius: 2.5,
  borderColor: 'divider',
  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.035)',
  transition: 'box-shadow 0.2s ease',
  '&:hover': {
    boxShadow: '0 5px 18px rgba(15, 23, 42, 0.07)',
  },
};

function SectionTitle({ number, title, subtitle }) {
  return (
    <Stack direction="row" spacing={1.5} alignItems="flex-start" sx={{ mb: 2.5 }}>
      <Box
        sx={{
          width: 34,
          height: 34,
          flexShrink: 0,
          borderRadius: 1.5,
          display: 'grid',
          placeItems: 'center',
          bgcolor: 'primary.50',
          color: 'primary.main',
          fontWeight: 800,
          fontSize: 14,
        }}
      >
        {number}
      </Box>

      <Box sx={{ minWidth: 0 }}>
        <Typography variant="subtitle1" fontWeight={750} lineHeight={1.4}>
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.35 }}>
          {subtitle}
        </Typography>
      </Box>
    </Stack>
  );
}

function FieldLabel({ children }) {
  return (
    <Typography variant="body2" fontWeight={650} color="text.primary" sx={{ mb: 0.8 }}>
      {children}
    </Typography>
  );
}

export default function NewTCApplicationPage() {
  const [searchParams] = useSearchParams();
  const preselectedStudentId = searchParams.get('studentId');
  const { selectedInstitute } = useAuth();

  const [search, setSearch] = useState('');
  const [students, setStudents] = useState([]);
  const [student, setStudent] = useState(null);
  const [loadingPreselected, setLoadingPreselected] = useState(Boolean(preselectedStudentId));
  const [form, setForm] = useState(initialForm);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const requestId = useRef(0);

  const hasMinimumSearchLength = search.trim().length >= 2;
  const visibleStudents = hasMinimumSearchLength ? students : [];

  const leavingYearOptions = useMemo(
    () => getAcademicYearOptions(student?.batch),
    [student?.batch],
  );

  // Auto-load student when navigated from Student Profile ("Start TC Application")
  useEffect(() => {
    if (!preselectedStudentId) return undefined;
    let active = true;

    studentsApi
      .getById(preselectedStudentId)
      .then((data) => {
        if (!active) return;
        setStudent(data);
        setSearch(data?.name || '');
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Unable to load student details for TC application.');
      })
      .finally(() => {
        if (active) setLoadingPreselected(false);
      });

    return () => {
      active = false;
    };
  }, [preselectedStudentId]);

  useEffect(() => {
    const id = ++requestId.current;
    let active = true;

    if (!hasMinimumSearchLength || (preselectedStudentId && student)) {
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
  }, [search, hasMinimumSearchLength, preselectedStudentId, student]);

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

    if (!form.leavingYear.trim()) {
      setError('Leaving year is required.');
      return;
    }

    if (!form.courseCompletionStatus) {
      setError('Please select Course Completion Status.');
      return;
    }

    if (!form.leavingReason.trim()) {
      setError('Reason for leaving is required.');
      return;
    }

    if (form.leavingReason === 'Other' && form.leavingReasonOther.trim().length < 3) {
      setError('Please enter the custom leaving reason (at least 3 characters).');
      return;
    }

    const studentInstituteId =
      student?.instituteId?._id || student?.instituteId || selectedInstitute?.id;

    const payload = {
      studentId: student._id,
      leavingYear: form.leavingYear.trim(),
      lastClassAttended: form.leavingYear.trim(),
      courseCompletionStatus: form.courseCompletionStatus,
      leavingReason: form.leavingReason.trim(),
      ...(form.leavingReason === 'Other'
        ? { leavingReasonOther: form.leavingReasonOther.trim() }
        : {}),
      documentsEnclosed: form.documentsEnclosed,
      declarations: form.declarations,
    };

    try {
      setSaving(true);

      const result = await clearanceApi.createApplication(payload, studentInstituteId);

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

  const checkboxSx = {
    ml: 0,
    mr: 0,
    minHeight: 40,
    '& .MuiFormControlLabel-label': {
      fontSize: 14,
      color: 'text.primary',
    },
  };

  const courseDisplay =
    student?.courseId?.name || student?.course?.name || student?.courseName || '—';

  return (
    <Box
      sx={{
        width: '100%',
        minWidth: 0,
        pb: 4,
      }}
    >
      <PageHeader
        title="New TC Application"
        subtitle="Select a student and submit the application for department clearance."
        backTo="/tc"
      />

      <Stack spacing={2.5} sx={{ mt: 2.5 }}>
        {error && (
          <Alert severity="error" onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" onClose={() => setSuccess('')}>
            {success}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit} noValidate>
          <Stack spacing={2.5}>
            {/* Two-column form layout */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: 'minmax(0, 1fr)',
                  md: 'repeat(2, minmax(0, 1fr))',
                },
                gap: 2.5,
                alignItems: 'stretch',
              }}
            >
              {/* 01 - Student Details */}
              <Card variant="outlined" sx={sectionCardSx}>
                <CardContent
                  sx={{
                    p: { xs: 2, sm: 2.5 },
                    '&:last-child': { pb: { xs: 2, sm: 2.5 } },
                  }}
                >
                  <SectionTitle
                    number="01"
                    title="Student Details"
                    subtitle="Existing student profile information is auto-filled."
                  />

                  {loadingPreselected ? (
                    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ py: 2 }}>
                      <CircularProgress size={20} />
                      <Typography variant="body2" color="text.secondary">
                        Loading student details...
                      </Typography>
                    </Stack>
                  ) : (
                    <>
                      <FieldLabel>Search student *</FieldLabel>

                      <Autocomplete
                        fullWidth
                        options={visibleStudents}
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
                          !hasMinimumSearchLength
                            ? 'Enter at least 2 characters'
                            : 'No students found'
                        }
                        slotProps={{
                          popper: {
                            sx: {
                              zIndex: (theme) => theme.zIndex.modal + 1,
                            },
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
                    </>
                  )}

                  {student ? (
                    <Paper
                      variant="outlined"
                      sx={{
                        mt: 2,
                        p: 1.75,
                        borderRadius: 1.5,
                        bgcolor: 'action.hover',
                      }}
                    >
                      <Typography fontWeight={750}>{student.name}</Typography>

                      <Box
                        sx={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                          gap: 1.5,
                          mt: 1.25,
                        }}
                      >
                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            Father&apos;s Name
                          </Typography>
                          <Typography variant="body2" fontWeight={650}>
                            {student.fatherName || '—'}
                          </Typography>
                        </Box>

                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            Mother&apos;s Name
                          </Typography>
                          <Typography variant="body2" fontWeight={650}>
                            {student.motherName || '—'}
                          </Typography>
                        </Box>

                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            Scholar Number
                          </Typography>
                          <Typography variant="body2" fontWeight={650}>
                            {student.scholarNo || '—'}
                          </Typography>
                        </Box>

                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            Enrollment Number
                          </Typography>
                          <Typography variant="body2" fontWeight={650}>
                            {student.enrollmentNo || '—'}
                          </Typography>
                        </Box>

                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            Course
                          </Typography>
                          <Typography variant="body2" fontWeight={650}>
                            {courseDisplay}
                          </Typography>
                        </Box>

                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            Branch
                          </Typography>
                          <Typography variant="body2" fontWeight={650}>
                            {student.branch || '—'}
                          </Typography>
                        </Box>

                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            Batch
                          </Typography>
                          <Typography variant="body2" fontWeight={650}>
                            {student.batch || '—'}
                          </Typography>
                        </Box>

                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            Roll Number
                          </Typography>
                          <Typography variant="body2" fontWeight={650}>
                            {student.rollNo || '—'}
                          </Typography>
                        </Box>
                      </Box>
                    </Paper>
                  ) : (
                    !loadingPreselected && (
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ display: 'block', mt: 1.5 }}
                      >
                        Enter at least 2 characters to search for a student.
                      </Typography>
                    )
                  )}
                </CardContent>
              </Card>

              {/* 02 - Leaving Details */}
              <Card variant="outlined" sx={sectionCardSx}>
                <CardContent
                  sx={{
                    p: { xs: 2, sm: 2.5 },
                    '&:last-child': { pb: { xs: 2, sm: 2.5 } },
                  }}
                >
                  <SectionTitle
                    number="02"
                    title="Leaving Details"
                    subtitle="Select leaving year, course completion status and leaving reason."
                  />

                  <Stack spacing={2.25}>
                    <Box>
                      <FieldLabel>Leaving Year *</FieldLabel>
                      <TextField
                        fullWidth
                        select
                        required
                        value={form.leavingYear}
                        onChange={(event) =>
                          setForm((old) => ({
                            ...old,
                            leavingYear: event.target.value,
                          }))
                        }
                      >
                        {leavingYearOptions.map((year) => (
                          <MenuItem key={year} value={year}>
                            {year}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Box>

                    <Box>
                      <FieldLabel>Course Completion Status *</FieldLabel>
                      <TextField
                        fullWidth
                        select
                        required
                        value={form.courseCompletionStatus}
                        onChange={(event) =>
                          setForm((old) => ({
                            ...old,
                            courseCompletionStatus: event.target.value,
                          }))
                        }
                        helperText="Determines final student status after TC handover (Passout / Left)."
                      >
                        <MenuItem value="">Select Course Completion Status</MenuItem>
                        {COURSE_COMPLETION_OPTIONS.map((option) => (
                          <MenuItem key={option.value} value={option.value}>
                            {option.label}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Box>

                    <Box>
                      <FieldLabel>Reason for leaving *</FieldLabel>
                      <TextField
                        fullWidth
                        select
                        required
                        value={form.leavingReason}
                        onChange={(event) =>
                          setForm((old) => ({
                            ...old,
                            leavingReason: event.target.value,
                            leavingReasonOther:
                              event.target.value === 'Other' ? old.leavingReasonOther : '',
                          }))
                        }
                      >
                        <MenuItem value="">Select Reason for Leaving</MenuItem>
                        {LEAVING_REASON_OPTIONS.map((reason) => (
                          <MenuItem key={reason} value={reason}>
                            {reason}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Box>

                    {form.leavingReason === 'Other' && (
                      <Box>
                        <FieldLabel>Specify leaving reason *</FieldLabel>
                        <TextField
                          fullWidth
                          required
                          multiline
                          minRows={2}
                          placeholder="Enter the actual reason for leaving"
                          value={form.leavingReasonOther}
                          onChange={(event) =>
                            setForm((old) => ({
                              ...old,
                              leavingReasonOther: event.target.value,
                            }))
                          }
                          slotProps={{
                            htmlInput: { maxLength: 250 },
                          }}
                        />
                      </Box>
                    )}
                  </Stack>
                </CardContent>
              </Card>

              {/* 03 - Documents */}
              <Card variant="outlined" sx={sectionCardSx}>
                <CardContent
                  sx={{
                    p: { xs: 2, sm: 2.5 },
                    '&:last-child': { pb: { xs: 2, sm: 2.5 } },
                  }}
                >
                  <SectionTitle
                    number="03"
                    title="Documents Enclosed"
                    subtitle="Select the documents submitted with the application."
                  />

                  <Stack spacing={0.5}>
                    <FormControlLabel
                      sx={checkboxSx}
                      control={
                        <Checkbox
                          checked={form.documentsEnclosed.tenthMarksheet}
                          onChange={(event) =>
                            updateDocument('tenthMarksheet', event.target.checked)
                          }
                        />
                      }
                      label="10th marksheet"
                    />

                    <Divider />

                    <FormControlLabel
                      sx={checkboxSx}
                      control={
                        <Checkbox
                          checked={form.documentsEnclosed.twelfthMarksheet}
                          onChange={(event) =>
                            updateDocument('twelfthMarksheet', event.target.checked)
                          }
                        />
                      }
                      label="12th marksheet"
                    />

                    <Divider />

                    <FormControlLabel
                      sx={checkboxSx}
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

              {/* 04 - Student Declarations */}
              <Card variant="outlined" sx={sectionCardSx}>
                <CardContent
                  sx={{
                    p: { xs: 2, sm: 2.5 },
                    '&:last-child': { pb: { xs: 2, sm: 2.5 } },
                  }}
                >
                  <SectionTitle
                    number="04"
                    title="Student Declarations"
                    subtitle="Confirm the student's declarations before submission."
                  />

                  <Stack spacing={0.5}>
                    <FormControlLabel
                      sx={checkboxSx}
                      control={
                        <Checkbox
                          checked={form.declarations.feesPaid}
                          onChange={(event) => updateDeclaration('feesPaid', event.target.checked)}
                        />
                      }
                      label="Fees paid"
                    />

                    <Divider />

                    <FormControlLabel
                      sx={checkboxSx}
                      control={
                        <Checkbox
                          checked={form.declarations.duesCleared}
                          onChange={(event) =>
                            updateDeclaration('duesCleared', event.target.checked)
                          }
                        />
                      }
                      label="Dues cleared"
                    />

                    <Divider />

                    <FormControlLabel
                      sx={checkboxSx}
                      control={
                        <Checkbox
                          checked={form.declarations.booksReturned}
                          onChange={(event) =>
                            updateDeclaration('booksReturned', event.target.checked)
                          }
                        />
                      }
                      label="Library books returned"
                    />
                  </Stack>
                </CardContent>
              </Card>
            </Box>

            {/* Submit area */}
            <Paper
              variant="outlined"
              sx={{
                p: { xs: 2, sm: 2.5 },
                borderRadius: 2.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 2,
                flexWrap: 'wrap',
                bgcolor: 'background.paper',
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography fontWeight={750}>Ready to submit?</Typography>
                <Typography variant="body2" color="text.secondary">
                  Review the application details before creating the clearance application.
                </Typography>
              </Box>

              <Button
                type="submit"
                variant="contained"
                disabled={saving || !student}
                size="large"
                sx={{
                  minWidth: { xs: '100%', sm: 230 },
                  minHeight: 44,
                  borderRadius: 1.75,
                  fontWeight: 700,
                  textTransform: 'none',
                  boxShadow: 'none',
                }}
              >
                {saving ? (
                  <CircularProgress size={21} color="inherit" />
                ) : (
                  'Create Clearance Application'
                )}
              </Button>
            </Paper>
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
}
