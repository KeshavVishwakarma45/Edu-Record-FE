import { useEffect, useMemo, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';

import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import CloseIcon from '@mui/icons-material/Close';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import FilterListRoundedIcon from '@mui/icons-material/FilterListRounded';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import RefreshRoundedIcon from '@mui/icons-material/Refresh';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import ContactPhoneOutlinedIcon from '@mui/icons-material/ContactPhoneOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';

import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  InputAdornment,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';

import { useList } from '@/hooks/useList';
import { useAuth } from '@/hooks/useAuth';
import { useRequest } from '@/hooks/useRequest';
import { useNotify } from '@/hooks/useNotify';

import { coursesApi } from '@/api/courses';
import { studentsApi } from '@/api/students';

import { STUDENT_STATUS_LIST, STUDENT_STATUSES } from '@/constants/statuses';
import { GENDER_LIST } from '@/constants/genders';
import { CATEGORY_LIST } from '@/constants/categories';
import { PERMISSIONS } from '@/constants/permissions';

import PageHeader from '@/components/PageHeader';
import FormDialog from '@/components/FormDialog';

import FormTextField from '@/components/form/FormTextField';
import FormDateField from '@/components/form/FormDateField';
import FormSelect from '@/components/form/FormSelect';
import FormPhotoUpload from '@/components/form/FormPhotoUpload';

import BulkImportButton from './BulkImportButton';

const EMPTY_ROWS = Object.freeze([]);

const genderOptions = GENDER_LIST.map((gender) => ({
  value: gender,
  label: gender,
}));

const categoryOptions = CATEGORY_LIST.map((category) => ({
  value: category,
  label: category,
}));

const RELIGION_OPTIONS = [
  { value: 'Hindu', label: 'Hindu' },
  { value: 'Muslim', label: 'Muslim' },
  { value: 'Christian', label: 'Christian' },
  { value: 'Sikh', label: 'Sikh' },
  { value: 'Buddhist', label: 'Buddhist' },
  { value: 'Jain', label: 'Jain' },
  { value: 'Other', label: 'Other' },
];

const validateNotBlank = (value) =>
  Boolean(String(value ?? '').trim()) || 'This field cannot be empty';

const validatePersonName = (value) => {
  const trimmedValue = String(value ?? '').trim();

  if (!trimmedValue) return 'Name is required';

  return (
    /^[\p{L}\p{M}\s.'’-]+$/u.test(trimmedValue) ||
    'Only letters, spaces, dots, hyphens and apostrophes are allowed'
  );
};

const validateMobile = (value) => {
  const trimmedValue = String(value ?? '').trim();

  if (!trimmedValue) return 'Mobile no is required';

  return /^[6-9]\d{9}$/.test(trimmedValue) || 'Enter a valid 10-digit Indian mobile number';
};

const validateAdmissionDate = (value, formValues) => {
  if (!value || !formValues.dob) return true;

  const admissionDate = dayjs(value);
  const dob = dayjs(formValues.dob);

  return !admissionDate.isBefore(dob, 'day') || 'Admission date cannot be before date of birth';
};

const DEFAULT_BATCH_SESSIONS = (() => {
  const currentYear = new Date().getFullYear();
  const sessions = [];
  for (let year = currentYear - 4; year <= currentYear + 1; year += 1) {
    sessions.push(`${year}-${year + 1}`);
  }
  return sessions;
})();

function StudentAcademicFields({ allInstitutes, selectedInstitute, existingBatches = [] }) {
  const { setValue } = useFormContext();

  const selectedFormInstitute = useWatch({
    name: 'instituteId',
  });
  const selectedCourseId = useWatch({
    name: 'courseId',
  });
  const currentBranch = useWatch({
    name: 'branch',
  });

  const instituteId = allInstitutes ? selectedFormInstitute : selectedInstitute?.id;

  const [loaded, setLoaded] = useState({
    instituteId: null,
    courses: [],
    error: false,
  });

  useEffect(() => {
    let ignore = false;

    setValue('courseId', '');
    setValue('branch', '');

    if (!instituteId) return undefined;

    coursesApi
      .list(
        {
          page: 1,
          limit: 100,
          sort: 'name',
        },
        instituteId,
      )
      .then(({ rows: courseRows = [] }) => {
        if (!ignore) {
          setLoaded({
            instituteId,
            courses: courseRows,
            error: false,
          });
        }
      })
      .catch(() => {
        if (!ignore) {
          setLoaded({
            instituteId,
            courses: [],
            error: true,
          });
        }
      });

    return () => {
      ignore = true;
    };
  }, [instituteId, setValue]);

  const isCurrentInstituteLoaded = loaded.instituteId === instituteId;
  const loading = Boolean(instituteId) && !isCurrentInstituteLoaded;
  const error = isCurrentInstituteLoaded && loaded.error;

  const courses = useMemo(
    () => (isCurrentInstituteLoaded ? loaded.courses : []),
    [isCurrentInstituteLoaded, loaded.courses],
  );

  const courseOptions = useMemo(
    () =>
      courses.map((course) => ({
        value: course._id,
        label: `${course.name}${course.branch ? ` - ${course.branch}` : ''} (${course.shortCode || '—'})`,
      })),
    [courses],
  );

  const selectedCourse = useMemo(
    () => courses.find((c) => c._id === selectedCourseId) || null,
    [courses, selectedCourseId],
  );

  const branchOptions = useMemo(() => {
    if (!selectedCourse) return [];
    const sameGroup = courses.filter((c) =>
      selectedCourse.shortCode
        ? c.shortCode === selectedCourse.shortCode
        : c._id === selectedCourse._id,
    );
    const branches = [
      ...new Set(sameGroup.map((c) => String(c.branch ?? '').trim()).filter(Boolean)),
    ];
    if (selectedCourse.branch && !branches.includes(selectedCourse.branch.trim())) {
      branches.push(selectedCourse.branch.trim());
    }
    if (branches.length === 0) {
      return [{ value: 'General', label: 'General (No Specialization)' }];
    }
    return branches.map((b) => ({ value: b, label: b }));
  }, [courses, selectedCourse]);

  useEffect(() => {
    if (!selectedCourse) return;
    if (selectedCourse.branch?.trim()) {
      if (currentBranch !== selectedCourse.branch.trim()) {
        setValue('branch', selectedCourse.branch.trim());
      }
    } else if (branchOptions.length === 1 && currentBranch !== branchOptions[0].value) {
      setValue('branch', branchOptions[0].value);
    }
  }, [selectedCourse, branchOptions, currentBranch, setValue]);

  const batchOptions = useMemo(() => {
    const merged = [...new Set([...DEFAULT_BATCH_SESSIONS, ...existingBatches.filter(Boolean)])];
    merged.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    return merged.map((b) => ({ value: b, label: b }));
  }, [existingBatches]);

  return (
    <>
      <FormSelect
        name="courseId"
        label="Course"
        options={courseOptions}
        rules={{
          required: 'Please select a course',
          validate: (value) =>
            courseOptions.some((course) => course.value === value) ||
            'Please select a valid course',
        }}
        disabled={!instituteId || loading || error || courseOptions.length === 0}
        helperText={
          !instituteId
            ? 'Please select an institute first'
            : error
              ? 'Unable to load courses'
              : loading
                ? 'Loading courses...'
                : courseOptions.length === 0
                  ? 'No courses available'
                  : ''
        }
        fullWidth
      />

      <FormSelect
        name="branch"
        label="Branch"
        options={branchOptions}
        rules={{
          required: 'Branch is required',
          validate: validateNotBlank,
        }}
        disabled={!selectedCourse || branchOptions.length === 0}
        helperText={!selectedCourse ? 'Select a course first' : ''}
        fullWidth
      />

      <FormSelect
        name="batch"
        label="Batch"
        options={batchOptions}
        rules={{
          required: 'Batch is required',
          validate: validateNotBlank,
        }}
        fullWidth
      />
    </>
  );
}

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    minHeight: 44,
    borderRadius: '10px',
    bgcolor: '#FFFFFF',
    fontSize: 13,
    '& fieldset': {
      borderColor: '#E2E6EE',
    },
    '&:hover fieldset': {
      borderColor: '#AAB7D5',
    },
    '&.Mui-focused fieldset': {
      borderColor: '#3662E3',
      borderWidth: 1.5,
    },
  },
  '& .MuiInputLabel-root': {
    fontSize: 13,
  },
};

const headerCellSx = {
  py: 1.8,
  px: 2,
  color: '#626B7A',
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: 0.5,
  textTransform: 'uppercase',
  whiteSpace: 'nowrap',
  bgcolor: '#F7F8FB',
  borderBottom: '1px solid #E9ECF2',
};

const bodyCellSx = {
  py: 1.8,
  px: 2,
  borderColor: '#EEF0F4',
  whiteSpace: 'nowrap',
  fontSize: 13,
};

const getStatusStyles = (status) => {
  if (status === STUDENT_STATUSES.STUDYING) {
    return {
      bgcolor: '#EAF0FF',
      color: '#2741AE',
      borderColor: '#D5E0FF',
    };
  }

  if (String(status).toLowerCase().includes('passed')) {
    return {
      bgcolor: '#E8F5ED',
      color: '#237A48',
      borderColor: '#CDE9D7',
    };
  }

  if (status === STUDENT_STATUSES.TC_ISSUED) {
    return {
      bgcolor: '#E3F2FD',
      color: '#1565C0',
      borderColor: '#BBDEFB',
    };
  }

  if (status === STUDENT_STATUSES.LEFT) {
    return {
      bgcolor: '#FFF3E0',
      color: '#E65100',
      borderColor: '#FFE0B2',
    };
  }

  return {
    bgcolor: '#F1F2F5',
    color: '#626B7A',
    borderColor: '#E1E4EA',
  };
};

function FormSection({ icon, title, description, children }) {
  return (
    <Box
      sx={{
        gridColumn: '1 / -1',
        mt: 1,
        mb: 0.5,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.25,
          pb: 1.5,
          mb: 2,
          borderBottom: '1px solid #E9ECF2',
        }}
      >
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: '10px',
            display: 'grid',
            placeItems: 'center',
            bgcolor: '#EFF2FD',
            color: '#3662E3',
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>

        <Box>
          <Typography
            sx={{
              fontSize: 14,
              fontWeight: 700,
              color: '#172033',
            }}
          >
            {title}
          </Typography>

          <Typography
            sx={{
              fontSize: 12,
              color: '#737C8B',
              mt: 0.25,
            }}
          >
            {description}
          </Typography>
        </Box>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            sm: 'repeat(2, minmax(0, 1fr))',
            md: 'repeat(3, minmax(0, 1fr))',
          },
          columnGap: 2,
          rowGap: 2.5,
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

export default function StudentsPage() {
  const { selectedInstitute, allInstitutes, realInstitutes, can } = useAuth();

  const notify = useNotify();
  const navigate = useNavigate();

  const { run: createStudent, loading: createLoading } = useRequest(studentsApi.create);

  const { run: uploadStudentPhoto, loading: photoUploadLoading } = useRequest(
    studentsApi.uploadPhoto,
  );

  const [open, setOpen] = useState(false);

  const [coursesResult, setCoursesResult] = useState({
    key: null,
    rows: [],
  });

  const [batchesResult, setBatchesResult] = useState({
    key: null,
    rows: [],
  });

  const {
    rows: studentRows,
    total: studentTotal,
    loading: studentsLoading,
    error: studentsError,
    params: tableParams,
    setParams: setTableParams,
    reload: reloadStudents,
  } = useList(studentsApi.list, {
    page: 1,
    limit: 25,
    sort: '-createdAt',
    search: '',
    courseId: '',
    batch: '',
    status: STUDENT_STATUSES.STUDYING,
    instituteId: '',
  });

  const coursesKey = JSON.stringify({
    allInstitutes,
    instituteId: tableParams.instituteId,
    selectedInstituteId: selectedInstitute?.id,
  });

  const batchesKey = JSON.stringify({
    allInstitutes,
    courseId: tableParams.courseId,
    instituteId: tableParams.instituteId,
    selectedInstituteId: selectedInstitute?.id,
  });

  const courses = coursesResult.key === coursesKey ? coursesResult.rows : EMPTY_ROWS;

  const batches = batchesResult.key === batchesKey ? batchesResult.rows : EMPTY_ROWS;

  const coursesLoading = coursesResult.key !== coursesKey;
  const batchesLoading = batchesResult.key !== batchesKey;

  useEffect(() => {
    let ignore = false;

    coursesApi
      .list({
        page: 1,
        limit: 100,
        sort: 'name',
        ...(allInstitutes && tableParams.instituteId
          ? { instituteId: tableParams.instituteId }
          : {}),
      })
      .then(({ rows = [] }) => {
        if (!ignore) {
          setCoursesResult({
            key: coursesKey,
            rows,
          });
        }
      })
      .catch((error) => {
        if (!ignore) {
          setCoursesResult({
            key: coursesKey,
            rows: [],
          });

          notify.error(error);
        }
      });

    return () => {
      ignore = true;
    };
  }, [allInstitutes, tableParams.instituteId, selectedInstitute?.id, notify, coursesKey]);

  useEffect(() => {
    let ignore = false;

    studentsApi
      .batches({
        ...(tableParams.courseId ? { courseId: tableParams.courseId } : {}),
        ...(allInstitutes && tableParams.instituteId
          ? { instituteId: tableParams.instituteId }
          : {}),
      })
      .then(({ batches: availableBatches = [] }) => {
        if (!ignore) {
          setBatchesResult({
            key: batchesKey,
            rows: availableBatches,
          });
        }
      })
      .catch((error) => {
        if (!ignore) {
          setBatchesResult({
            key: batchesKey,
            rows: [],
          });

          notify.error(error);
        }
      });

    return () => {
      ignore = true;
    };
  }, [
    allInstitutes,
    tableParams.courseId,
    tableParams.instituteId,
    selectedInstitute?.id,
    notify,
    batchesKey,
  ]);

  const courseNames = useMemo(
    () => new Map(courses.map((course) => [String(course._id), course.name || course.shortCode])),
    [courses],
  );

  const courseShortCodes = useMemo(
    () => new Map(courses.map((course) => [String(course._id), course.shortCode || course.name])),
    [courses],
  );

  const handleSave = async (values) => {
    const instituteId = allInstitutes ? values.instituteId : selectedInstitute?.id;

    if (!instituteId) {
      notify.error('Please select one institute first');
      return;
    }

    const { photo, instituteId: _formInstituteId, semester: _semester, ...studentData } = values;

    const payload = {
      ...studentData,
      track: String(values.track ?? '').trim(),
      dob: dayjs(values.dob).format('YYYY-MM-DD'),
      admissionDate: dayjs(values.admissionDate).format('YYYY-MM-DD'),
    };

    const createdStudent = await createStudent(payload, instituteId);

    if (photo) {
      try {
        await uploadStudentPhoto(createdStudent._id, photo, instituteId);

        notify.success('Student and photo added successfully');
      } catch {
        notify.error('Student created, but photo upload failed. Please try uploading again.');
      }
    } else {
      notify.success('Student added successfully');
    }

    setOpen(false);
    reloadStudents();
  };

  const instituteOptions = realInstitutes.map((institute) => ({
    value: institute.id,
    label: `${institute.shortCode} - ${institute.name}`,
  }));

  const activeFilters = [
    ...(tableParams.search ? [{ key: 'search', label: `Search: ${tableParams.search}` }] : []),

    ...(tableParams.courseId
      ? [
          {
            key: 'courseId',
            label: `Course: ${courseNames.get(tableParams.courseId) || 'Selected'}`,
          },
        ]
      : []),

    ...(tableParams.batch ? [{ key: 'batch', label: `Batch: ${tableParams.batch}` }] : []),

    ...(tableParams.status ? [{ key: 'status', label: `Status: ${tableParams.status}` }] : []),

    ...(allInstitutes && tableParams.instituteId
      ? [
          {
            key: 'instituteId',
            label: `Institute: ${
              realInstitutes.find((item) => item.id === tableParams.instituteId)?.shortCode ||
              'Selected'
            }`,
          },
        ]
      : []),
  ];

  const clearFilters = () =>
    setTableParams({
      search: '',
      courseId: '',
      batch: '',
      status: '',
      instituteId: '',
      page: 1,
    });

  const removeFilter = (key) =>
    setTableParams({
      [key]: '',
      page: 1,
    });

  const initials = (name = '') =>
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] || '')
      .join('')
      .toUpperCase();

  const getStudentYear = (student) => {
    const match = String(student.batch ?? '')
      .trim()
      .match(/^(\d{4})\s*[-/]\s*(\d{2}|\d{4})$/);

    if (!match) return '—';

    const startYear = Number(match[1]);
    const currentYear = new Date().getFullYear();

    const yearNumber = currentYear - startYear + 1;

    const endYear = Number(match[2].length === 2 ? `${match[1].slice(0, 2)}${match[2]}` : match[2]);

    if (currentYear < startYear || currentYear > endYear || yearNumber < 1) {
      return '—';
    }

    return `${yearNumber} Year`;
  };

  const startRow = studentTotal === 0 ? 0 : (tableParams.page - 1) * tableParams.limit + 1;

  const endRow = Math.min(tableParams.page * tableParams.limit, studentTotal);

  const openStudentProfile = (student) => {
    const studentId = student._id || student.id;

    if (!studentId) {
      notify.error('Student profile could not be opened: student ID is missing');
      return;
    }

    navigate(`/students/${studentId}`);
  };

  const handleStudentRowKeyDown = (event, student) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openStudentProfile(student);
    }
  };

  return (
    <>
      <PageHeader
        title="Students"
        subtitle={`All students of ${
          selectedInstitute?.shortCode === 'ALL'
            ? 'all institutes'
            : selectedInstitute?.shortCode || 'the selected institute'
        }. Open a student to see results, documents, clearance and TC.`}
        actions={
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              alignItems: 'stretch',
              justifyContent: { xs: 'stretch', sm: 'flex-end' },
              gap: 1.5,
              width: { xs: '100%', sm: 'auto' },
              '& .MuiButton-root': {
                width: { xs: '100%', sm: 'auto' },
                minHeight: 40,
                borderRadius: '999px',
                px: 2.25,
                fontWeight: 700,
                textTransform: 'none',
              },
            }}
          >
            {can(PERMISSIONS.STUDENT_IMPORT) && <BulkImportButton onImported={reloadStudents} />}

            {can(PERMISSIONS.STUDENT_WRITE) && (
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setOpen(true)}
                sx={{
                  minWidth: { sm: 145 },
                  boxShadow: 'none',
                  '&:hover': {
                    boxShadow: '0 4px 12px rgba(54, 98, 227, 0.20)',
                  },
                }}
              >
                Add Student
              </Button>
            )}
          </Box>
        }
      />

      <Paper
        variant="outlined"
        sx={{
          mt: 3,
          borderRadius: '14px',
          overflow: 'hidden',
          borderColor: '#E6E9F0',
          bgcolor: '#FFFFFF',
          boxShadow: '0 2px 10px rgba(20, 34, 66, 0.025)',
        }}
      >
        {/* FILTER PANEL */}
        <Box
          sx={{
            p: { xs: 2, sm: 2.5 },
            pb: 2.25,
            bgcolor: '#FFFFFF',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              mb: 2,
            }}
          >
            <FilterListRoundedIcon sx={{ color: '#3662E3', fontSize: 19 }} />

            <Typography
              sx={{
                fontSize: 13,
                fontWeight: 700,
                color: '#172033',
              }}
            >
              Find students
            </Typography>

            <Typography
              sx={{
                fontSize: 12,
                color: '#8A92A0',
                ml: 0.5,
              }}
            >
              Search and filter the directory
            </Typography>
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'minmax(0, 1fr)',
                sm: 'repeat(2, minmax(0, 1fr))',
                lg: allInstitutes
                  ? 'minmax(230px, 1.7fr) repeat(4, minmax(125px, 1fr))'
                  : 'minmax(250px, 1.8fr) repeat(3, minmax(145px, 1fr))',
              },
              gap: 1.5,
              alignItems: 'center',
            }}
          >
            <TextField
              label="Search students"
              placeholder="Name, scholar no., mobile..."
              value={tableParams.search ?? ''}
              onChange={(event) =>
                setTableParams({
                  search: event.target.value,
                  page: 1,
                })
              }
              size="small"
              fullWidth
              sx={fieldSx}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ fontSize: 19, color: '#8992A3' }} />
                    </InputAdornment>
                  ),
                },
              }}
            />

            {allInstitutes && (
              <TextField
                select
                label="Institute"
                value={tableParams.instituteId ?? ''}
                onChange={(event) =>
                  setTableParams({
                    instituteId: event.target.value,
                    courseId: '',
                    batch: '',
                    page: 1,
                  })
                }
                size="small"
                fullWidth
                sx={fieldSx}
              >
                <MenuItem value="">All institutes</MenuItem>

                {realInstitutes.map((institute) => (
                  <MenuItem key={institute.id} value={institute.id}>
                    {institute.shortCode}
                  </MenuItem>
                ))}
              </TextField>
            )}

            <TextField
              select
              label="Course"
              value={tableParams.courseId ?? ''}
              onChange={(event) =>
                setTableParams({
                  courseId: event.target.value,
                  batch: '',
                  page: 1,
                })
              }
              size="small"
              fullWidth
              disabled={coursesLoading}
              sx={fieldSx}
            >
              <MenuItem value="">All courses</MenuItem>

              {courses.map((course) => (
                <MenuItem key={course._id} value={course._id}>
                  {course.name}
                  {course.branch ? ` - ${course.branch}` : ''}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Batch"
              value={tableParams.batch ?? ''}
              onChange={(event) =>
                setTableParams({
                  batch: event.target.value,
                  page: 1,
                })
              }
              size="small"
              fullWidth
              disabled={batchesLoading}
              sx={fieldSx}
            >
              <MenuItem value="">All batches</MenuItem>

              {batches.map((batch) => (
                <MenuItem key={batch} value={batch}>
                  {batch}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Status"
              value={tableParams.status ?? ''}
              onChange={(event) =>
                setTableParams({
                  status: event.target.value,
                  page: 1,
                })
              }
              size="small"
              fullWidth
              sx={fieldSx}
            >
              <MenuItem value="">All statuses</MenuItem>

              {STUDENT_STATUS_LIST.map((status) => (
                <MenuItem key={status} value={status}>
                  {status}
                </MenuItem>
              ))}
            </TextField>
          </Box>
        </Box>

        {/* ACTIVE FILTERS */}
        <Box
          sx={{
            minHeight: 54,
            px: { xs: 2, sm: 2.5 },
            py: 1.25,
            borderTop: '1px solid #EEF0F4',
            borderBottom: '1px solid #EEF0F4',
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            flexWrap: 'wrap',
            bgcolor: '#FAFBFD',
          }}
        >
          <Typography
            sx={{
              fontSize: 12,
              fontWeight: 700,
              color: '#626B7A',
              mr: 0.5,
            }}
          >
            Active filters
          </Typography>

          {activeFilters.length === 0 ? (
            <Typography sx={{ fontSize: 12, color: '#939BA8' }}>No filters applied</Typography>
          ) : (
            activeFilters.map((filter) => (
              <Chip
                key={filter.key}
                label={filter.label}
                size="small"
                onDelete={() => removeFilter(filter.key)}
                deleteIcon={<CloseIcon sx={{ fontSize: 15 }} />}
                sx={{
                  height: 28,
                  bgcolor: '#EFF2FD',
                  color: '#2741AE',
                  fontWeight: 600,
                  borderRadius: '7px',
                  border: '1px solid #DCE4FA',
                  '& .MuiChip-label': {
                    px: 1.1,
                    fontSize: 11,
                  },
                  '& .MuiChip-deleteIcon': {
                    color: '#526CB5',
                    mr: 0.5,
                  },
                }}
              />
            ))
          )}

          {activeFilters.length > 0 && (
            <Button
              size="small"
              onClick={clearFilters}
              sx={{
                ml: { sm: 'auto' },
                minHeight: 30,
                px: 1,
                color: '#3662E3',
                fontSize: 12,
                fontWeight: 700,
                textTransform: 'none',
              }}
            >
              Clear all
            </Button>
          )}
        </Box>

        {/* DIRECTORY HEADING */}
        <Box
          sx={{
            px: { xs: 2, sm: 2.5 },
            py: 2.25,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
            flexWrap: 'wrap',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
            }}
          >
            <Box
              sx={{
                width: 42,
                height: 42,
                borderRadius: '11px',
                display: 'grid',
                placeItems: 'center',
                bgcolor: '#EFF2FD',
                color: '#3662E3',
                flexShrink: 0,
              }}
            >
              <PeopleAltOutlinedIcon sx={{ fontSize: 21 }} />
            </Box>

            <Box>
              <Typography
                sx={{
                  fontSize: 16,
                  fontWeight: 700,
                  color: '#172033',
                  lineHeight: 1.4,
                }}
              >
                Student directory
              </Typography>

              <Typography
                sx={{
                  fontSize: 12,
                  color: '#7B8493',
                  mt: 0.35,
                }}
              >
                Manage student records and academic information.
              </Typography>
            </Box>
          </Box>

          <Chip
            icon={<PeopleAltOutlinedIcon sx={{ fontSize: '16px !important' }} />}
            label={`${studentTotal} students`}
            size="small"
            sx={{
              height: 30,
              borderRadius: '8px',
              bgcolor: '#EFF2FD',
              color: '#2741AE',
              fontWeight: 700,
              '& .MuiChip-label': {
                px: 1,
                fontSize: 12,
              },
              '& .MuiChip-icon': {
                color: '#3662E3',
                ml: 1,
              },
            }}
          />
        </Box>

        {/* STUDENT TABLE */}
        <TableContainer
          sx={{
            overflowX: 'auto',
            borderTop: '1px solid #EEF0F4',
            '&::-webkit-scrollbar': {
              height: 7,
            },
            '&::-webkit-scrollbar-thumb': {
              bgcolor: '#CCD2DE',
              borderRadius: 10,
            },
          }}
        >
          <Table
            sx={{
              minWidth: 1320,
              tableLayout: 'auto',
            }}
          >
            <TableHead>
              <TableRow>
                <TableCell sx={{ ...headerCellSx, width: 65 }}>S.No.</TableCell>

                <TableCell sx={headerCellSx}>Scholar No.</TableCell>

                <TableCell
                  sx={{
                    ...headerCellSx,
                    minWidth: 245,
                  }}
                >
                  Student
                </TableCell>

                <TableCell sx={headerCellSx}>Course</TableCell>

                <TableCell sx={headerCellSx}>Batch</TableCell>

                <TableCell sx={headerCellSx}>Enrollment No.</TableCell>

                <TableCell sx={headerCellSx}>Mobile</TableCell>

                <TableCell sx={headerCellSx}>Track / Place</TableCell>

                <TableCell sx={headerCellSx}>Year</TableCell>

                <TableCell sx={headerCellSx}>Status</TableCell>

                <TableCell
                  sx={{
                    ...headerCellSx,
                    textAlign: 'center',
                    width: 105,
                  }}
                >
                  Action
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {studentsError ? (
                <TableRow>
                  <TableCell colSpan={11} align="center" sx={{ py: 8 }}>
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        flexDirection: 'column',
                        gap: 1,
                      }}
                    >
                      <Box
                        sx={{
                          width: 48,
                          height: 48,
                          display: 'grid',
                          placeItems: 'center',
                          borderRadius: '50%',
                          bgcolor: '#FDEEEE',
                          color: '#D14343',
                        }}
                      >
                        <RefreshRoundedIcon />
                      </Box>

                      <Typography
                        sx={{
                          fontWeight: 700,
                          color: '#263044',
                          fontSize: 14,
                        }}
                      >
                        Unable to load students
                      </Typography>

                      <Typography
                        sx={{
                          color: '#7B8493',
                          fontSize: 12,
                        }}
                      >
                        Something went wrong while fetching student records.
                      </Typography>

                      <Button
                        variant="outlined"
                        size="small"
                        onClick={reloadStudents}
                        startIcon={<RefreshRoundedIcon />}
                        sx={{
                          mt: 1,
                          borderRadius: '999px',
                          textTransform: 'none',
                          fontWeight: 700,
                        }}
                      >
                        Try again
                      </Button>
                    </Box>
                  </TableCell>
                </TableRow>
              ) : studentsLoading ? (
                <TableRow>
                  <TableCell colSpan={11} align="center" sx={{ py: 8 }}>
                    <CircularProgress size={30} />

                    <Typography
                      sx={{
                        mt: 1.5,
                        color: '#7B8493',
                        fontSize: 12,
                      }}
                    >
                      Loading student records...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : studentRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} align="center" sx={{ py: 8 }}>
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        flexDirection: 'column',
                        gap: 1,
                      }}
                    >
                      <Box
                        sx={{
                          width: 54,
                          height: 54,
                          borderRadius: '15px',
                          display: 'grid',
                          placeItems: 'center',
                          bgcolor: '#EFF2FD',
                          color: '#3662E3',
                        }}
                      >
                        <PeopleAltOutlinedIcon sx={{ fontSize: 26 }} />
                      </Box>

                      <Typography
                        sx={{
                          fontWeight: 700,
                          color: '#263044',
                          fontSize: 14,
                        }}
                      >
                        No students found
                      </Typography>

                      <Typography
                        sx={{
                          color: '#7B8493',
                          fontSize: 12,
                        }}
                      >
                        Try changing your search or filters to find students.
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              ) : (
                studentRows.map((student, index) => (
                  <TableRow
                    key={student._id || student.id}
                    hover
                    role="link"
                    tabIndex={0}
                    aria-label={`Open profile of ${student.name}`}
                    onClick={() => openStudentProfile(student)}
                    onKeyDown={(event) => handleStudentRowKeyDown(event, student)}
                    sx={{
                      cursor: 'pointer',
                      transition: 'background-color 140ms ease',
                      '&:hover': {
                        bgcolor: '#F7F9FE',
                      },
                      '&:focus-visible': {
                        outline: '2px solid',
                        outlineColor: 'primary.main',
                        outlineOffset: '-2px',
                      },
                      '&:last-child td': {
                        borderBottom: 0,
                      },
                    }}
                  >
                    <TableCell
                      sx={{
                        ...bodyCellSx,
                        color: '#8A92A0',
                        fontWeight: 600,
                        fontSize: 12,
                      }}
                    >
                      {(tableParams.page - 1) * tableParams.limit + index + 1}
                    </TableCell>

                    <TableCell
                      sx={{
                        ...bodyCellSx,
                        fontWeight: 700,
                        color: '#35415A',
                      }}
                    >
                      {student.scholarNo || '—'}
                    </TableCell>

                    <TableCell
                      sx={{
                        ...bodyCellSx,
                        minWidth: 245,
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1.5,
                          minWidth: 0,
                        }}
                      >
                        <Avatar
                          src={student.photoUrl || student.photo}
                          alt={student.name}
                          sx={{
                            width: 40,
                            height: 40,
                            flexShrink: 0,
                            bgcolor: '#EFF2FD',
                            color: '#2741AE',
                            fontSize: 12,
                            fontWeight: 700,
                            border: '1px solid #DCE4FA',
                          }}
                        >
                          {initials(student.name)}
                        </Avatar>

                        <Box sx={{ minWidth: 0 }}>
                          <Typography
                            sx={{
                              fontSize: 13,
                              fontWeight: 700,
                              color: '#172033',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              maxWidth: 190,
                            }}
                          >
                            {student.name || 'Unnamed student'}
                          </Typography>

                          <Typography
                            sx={{
                              display: 'block',
                              fontSize: 11,
                              color: '#828B9A',
                              mt: 0.35,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              maxWidth: 190,
                            }}
                          >
                            {student.fatherName
                              ? `${
                                  student.gender === 'Female' ? 'D/o' : 'S/o'
                                } ${student.fatherName}`
                              : 'Father name not available'}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>

                    <TableCell sx={bodyCellSx}>
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 0.75,
                          color: '#46536A',
                          fontWeight: 600,
                        }}
                      >
                        <SchoolOutlinedIcon sx={{ fontSize: 16, color: '#8995AA' }} />

                        {courseShortCodes.get(String(student.courseId?._id || student.courseId)) ||
                          '—'}
                      </Box>
                    </TableCell>

                    <TableCell sx={bodyCellSx}>{student.batch || '—'}</TableCell>

                    <TableCell sx={bodyCellSx}>{student.enrollmentNo || '—'}</TableCell>

                    <TableCell sx={bodyCellSx}>{student.mobile || '—'}</TableCell>

                    <TableCell sx={bodyCellSx}>{student.track || '—'}</TableCell>

                    <TableCell sx={bodyCellSx}>{getStudentYear(student)}</TableCell>

                    <TableCell sx={bodyCellSx}>
                      <Chip
                        label={student.status || '—'}
                        size="small"
                        variant="outlined"
                        sx={{
                          ...getStatusStyles(student.status),
                          height: 25,
                          borderRadius: '7px',
                          fontWeight: 700,
                          borderWidth: 1,
                          '& .MuiChip-label': {
                            px: 1.1,
                            fontSize: 11,
                          },
                        }}
                      />
                    </TableCell>

                    <TableCell
                      sx={{
                        ...bodyCellSx,
                        textAlign: 'center',
                      }}
                    >
                      <Button
                        size="small"
                        variant="outlined"
                        endIcon={<OpenInNewIcon sx={{ fontSize: 14 }} />}
                        onClick={(event) => {
                          event.stopPropagation();
                          openStudentProfile(student);
                        }}
                        sx={{
                          minWidth: 82,
                          minHeight: 32,
                          borderRadius: '8px',
                          fontSize: 11,
                          fontWeight: 700,
                          textTransform: 'none',
                          borderColor: '#D7DFF2',
                          color: '#3662E3',
                          '&:hover': {
                            bgcolor: '#EFF2FD',
                            borderColor: '#3662E3',
                          },
                        }}
                      >
                        Open
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* PAGINATION */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1,
            borderTop: '1px solid #EEF0F4',
            px: { xs: 2, sm: 2.5 },
            py: 0.75,
            bgcolor: '#FFFFFF',
          }}
        >
          <Typography
            sx={{
              fontSize: 12,
              color: '#7B8493',
              fontWeight: 500,
            }}
          >
            Showing{' '}
            <Box component="span" sx={{ fontWeight: 700, color: '#35415A' }}>
              {startRow}–{endRow}
            </Box>{' '}
            of{' '}
            <Box component="span" sx={{ fontWeight: 700, color: '#35415A' }}>
              {studentTotal}
            </Box>{' '}
            students
          </Typography>

          <TablePagination
            component="div"
            count={studentTotal}
            page={studentTotal === 0 ? 0 : tableParams.page - 1}
            rowsPerPage={tableParams.limit}
            rowsPerPageOptions={[10, 25, 50, 100]}
            labelRowsPerPage="Rows per page:"
            labelDisplayedRows={() => ''}
            onPageChange={(_event, page) => setTableParams({ page: page + 1 })}
            onRowsPerPageChange={(event) =>
              setTableParams({
                limit: Number(event.target.value),
                page: 1,
              })
            }
            sx={{
              '& .MuiTablePagination-displayedRows': {
                display: 'none',
              },
              '& .MuiToolbar-root': {
                minHeight: 48,
                pl: 0,
                pr: 0,
              },
              '& .MuiTablePagination-selectLabel, & .MuiTablePagination-select': {
                fontSize: 12,
              },
              '& .MuiTablePagination-actions button': {
                borderRadius: '8px',
              },
            }}
          />
        </Box>
      </Paper>

      {/* ADD STUDENT DIALOG */}
      <FormDialog
        open={open}
        title="Add Student"
        maxWidth="lg"
        contentSpacing={0}
        defaultValues={{
          instituteId: '',
          scholarNo: '',
          enrollmentNo: '',
          rollNo: '',
          name: '',
          fatherName: '',
          motherName: '',
          dob: null,
          gender: '',
          category: '',
          admissionDate: null,
          mobile: '',
          religion: '',
          address: '',
          photo: null,
          courseId: '',
          branch: '',
          batch: '',
          track: '',
        }}
        onSubmit={handleSave}
        loading={createLoading || photoUploadLoading}
        onClose={() => setOpen(false)}
        submitLabel="Save Student"
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr)',
            rowGap: 2.5,
            py: 1,
            width: '100%',
          }}
        >
          {allInstitutes && (
            <Box
              sx={{
                p: 2,
                border: '1px solid #E6E9F0',
                borderRadius: '12px',
                bgcolor: '#FAFBFD',
              }}
            >
              <FormSelect
                name="instituteId"
                label="Institute"
                options={instituteOptions}
                rules={{
                  required: 'Please select an institute',
                }}
                fullWidth
              />
            </Box>
          )}

          <FormSection
            icon={<PersonOutlineRoundedIcon sx={{ fontSize: 19 }} />}
            title="Student details"
            description="Basic identity and personal information."
          >
            <FormTextField
              name="scholarNo"
              label="Scholar Number"
              placeholder="Enter Scholar Number"
              autoComplete="off"
              rules={{
                required: 'Scholar number is required',
                validate: validateNotBlank,
              }}
              fullWidth
            />

            <FormTextField
              name="enrollmentNo"
              label="Enrollment Number"
              placeholder="Enter Enrollment Number"
              autoComplete="off"
              fullWidth
            />

            <FormTextField
              name="rollNo"
              label="Roll Number"
              placeholder="Enter Roll Number"
              autoComplete="off"
              fullWidth
            />

            <FormTextField
              name="name"
              label="Student Name"
              placeholder="Enter Student Name"
              autoComplete="off"
              rules={{
                required: 'Student name is required',
                validate: validatePersonName,
              }}
              fullWidth
            />

            <FormTextField
              name="fatherName"
              label="Father's Name"
              placeholder="Enter Father's Name"
              autoComplete="off"
              rules={{
                required: "Father's name is required",
                validate: validatePersonName,
              }}
              fullWidth
            />

            <FormTextField
              name="motherName"
              label="Mother's Name"
              placeholder="Enter Mother's Name"
              autoComplete="off"
              rules={{
                validate: (value) => !String(value ?? '').trim() || validatePersonName(value),
              }}
              fullWidth
            />
          </FormSection>

          <FormSection
            icon={<MenuBookOutlinedIcon sx={{ fontSize: 19 }} />}
            title="Academic details"
            description="Course, branch, batch and admission information."
          >
            <StudentAcademicFields
              allInstitutes={allInstitutes}
              selectedInstitute={selectedInstitute}
              existingBatches={batches}
            />

            <FormTextField
              name="track"
              label="Track / Place"
              placeholder="Enter Track / Place"
              autoComplete="off"
              fullWidth
            />

            <FormDateField
              name="admissionDate"
              label="Admission Date"
              rules={{
                required: 'Admission date is required',
                validate: validateAdmissionDate,
                deps: ['dob'],
              }}
              disableFuture
              slotProps={{
                textField: {
                  fullWidth: true,
                  sx: { width: '100%' },
                },
              }}
              sx={{ width: '100%' }}
            />

            <FormDateField
              name="dob"
              label="Date of Birth"
              rules={{
                required: 'Date of birth is required',
              }}
              disableFuture
              slotProps={{
                textField: {
                  fullWidth: true,
                  sx: { width: '100%' },
                },
              }}
              sx={{ width: '100%' }}
            />
          </FormSection>

          <FormSection
            icon={<ContactPhoneOutlinedIcon sx={{ fontSize: 19 }} />}
            title="Personal and contact details"
            description="Contact information and additional details."
          >
            <FormSelect
              name="gender"
              label="Gender"
              options={genderOptions}
              rules={{
                required: 'Please select gender',
              }}
              fullWidth
            />

            <FormSelect
              name="category"
              label="Category"
              options={categoryOptions}
              rules={{
                required: 'Please select category',
              }}
              fullWidth
            />

            <FormTextField
              name="mobile"
              label="Mobile Number"
              placeholder="Enter 10-digit Mobile Number"
              type="tel"
              autoComplete="off"
              onInput={(event) => {
                event.target.value = event.target.value.replace(/\D/g, '').slice(0, 10);
              }}
              slotProps={{
                htmlInput: {
                  maxLength: 10,
                  inputMode: 'numeric',
                  pattern: '[0-9]*',
                },
              }}
              rules={{
                required: 'Mobile number is required',
                validate: validateMobile,
              }}
              fullWidth
            />

            <FormSelect name="religion" label="Religion" options={RELIGION_OPTIONS} fullWidth />

            <FormTextField
              name="address"
              label="Address"
              placeholder="Enter complete residential address"
              multiline
              rows={3}
              rules={{
                required: 'Address is required',
                validate: (value) =>
                  String(value ?? '').trim().length >= 5 || 'Address must be at least 5 characters',
              }}
              fullWidth
              sx={{
                gridColumn: { xs: '1', sm: '1 / -1', md: '1 / -1' },
              }}
            />

            <Box
              sx={{
                gridColumn: { xs: '1', sm: '1 / -1', md: '1 / -1' },
              }}
            >
              <FormPhotoUpload name="photo" label="Student Photo" />
            </Box>
          </FormSection>
        </Box>
      </FormDialog>
    </>
  );
}
