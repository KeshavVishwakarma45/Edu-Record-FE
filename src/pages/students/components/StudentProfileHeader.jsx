import { useEffect, useState } from 'react';

import {
  Avatar,
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  Paper,
  Tooltip,
  Typography,
} from '@mui/material';

import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import ConfirmationNumberOutlinedIcon from '@mui/icons-material/ConfirmationNumberOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import ArrowForwardOutlinedIcon from '@mui/icons-material/ArrowForwardOutlined';

import { studentsApi } from '@/api/students';
import { useAuth } from '@/hooks/useAuth';

const formatDisplayDate = (value) => {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
};

const detailItems = [
  {
    label: 'Scholar Number',
    key: 'scholarNo',
    icon: BadgeOutlinedIcon,
  },
  {
    label: 'University Enrollment',
    key: 'enrollmentNo',
    icon: DescriptionOutlinedIcon,
  },
  {
    label: 'Roll Number',
    key: 'rollNo',
    icon: ConfirmationNumberOutlinedIcon,
  },
  {
    label: 'Date of Birth',
    key: 'dob',
    icon: CalendarMonthOutlinedIcon,
  },
  {
    label: 'Category',
    key: 'category',
    icon: SchoolOutlinedIcon,
  },
  {
    label: 'Mobile Number',
    key: 'mobile',
    icon: PhoneOutlinedIcon,
  },
  {
    label: 'Address',
    key: 'address',
    icon: LocationOnOutlinedIcon,
  },
];

const StudentDetailCard = ({ item, value }) => {
  const Icon = item.icon;

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 1.5,
        minWidth: 0,
        p: 2,
        border: 1,
        borderColor: 'divider',
        borderRadius: 2.5,
        bgcolor: 'background.paper',
        transition: 'border-color 150ms ease, background-color 150ms ease',
        '&:hover': {
          borderColor: 'primary.light',
          bgcolor: 'action.hover',
        },
      }}
    >
      <Box
        sx={{
          width: 36,
          height: 36,
          borderRadius: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          bgcolor: 'primary.50',
          color: 'primary.main',
        }}
      >
        <Icon sx={{ fontSize: 19 }} />
      </Box>

      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography
          sx={{
            fontSize: 11,
            fontWeight: 700,
            color: 'text.secondary',
            letterSpacing: '0.045em',
            textTransform: 'uppercase',
            lineHeight: 1.5,
          }}
        >
          {item.label}
        </Typography>

        <Typography
          sx={{
            mt: 0.6,
            fontSize: 14,
            fontWeight: 650,
            color: 'text.primary',
            overflowWrap: 'anywhere',
            lineHeight: 1.5,
          }}
        >
          {value || '—'}
        </Typography>
      </Box>
    </Box>
  );
};

const StudentProfileHeader = ({
  student,
  courses = [],
  onEdit,
  onStartTC,
  onDelete,
  onPhotoChange,
  canWrite = false,
  canStartTC = false,
  photoUploading = false,
}) => {
  const [photoUrl, setPhotoUrl] = useState('');
  const { selectedInstitute } = useAuth();

  const instituteId = student?.instituteId?._id || student?.instituteId || selectedInstitute?.id;

  useEffect(() => {
    let isActive = true;
    let objectUrl = '';

    const loadPhoto = async () => {
      if (!student?.photo || !instituteId) {
        setPhotoUrl('');
        return;
      }

      try {
        const blob = await studentsApi.getPhoto(student.photo, instituteId);

        if (!isActive) return;

        objectUrl = URL.createObjectURL(blob);
        setPhotoUrl(objectUrl);
      } catch {
        if (isActive) setPhotoUrl('');
      }
    };

    loadPhoto();

    return () => {
      isActive = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [student?.photo, instituteId]);

  if (!student) return null;

  const courseId = student.courseId?._id || student.courseId;

  const matchedCourse = courses.find((course) => course._id === courseId);

  const courseName =
    matchedCourse?.name ||
    student.course?.name ||
    student.courseName ||
    (typeof student.course === 'string' ? student.course : '') ||
    '—';

  const batch =
    student.batch ||
    student.academicSession?.name ||
    student.academicSession ||
    student.session?.name ||
    student.session ||
    '—';

  const status = student.status || 'Unknown';
  const normalizedStatus = status.toLowerCase();

  const statusColor =
    normalizedStatus === 'studying'
      ? 'primary'
      : normalizedStatus === 'passed out'
        ? 'success'
        : normalizedStatus === 'tc issued'
          ? 'info'
          : normalizedStatus === 'left'
            ? 'warning'
            : 'default';

  const parentDetails =
    student.fatherName || student.motherName
      ? `${student.gender?.toLowerCase() === 'female' ? 'D/o' : 'S/o'} ${
          student.fatherName || '—'
        }${student.motherName ? ` and ${student.motherName}` : ''}`
      : '';

  const displayDetails = detailItems.map((item) => ({
    ...item,
    value: item.key === 'dob' ? formatDisplayDate(student.dob) : student[item.key],
  }));

  return (
    <Paper
      variant="outlined"
      sx={{
        overflow: 'hidden',
        borderRadius: 3,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        boxShadow: '0 3px 12px rgba(15, 23, 42, 0.035)',
      }}
    >
      {/* Profile identity section */}
      <Box
        sx={{
          p: {
            xs: 2,
            sm: 2.5,
            md: 3,
          },
          background:
            'linear-gradient(115deg, rgba(54,98,227,0.075) 0%, rgba(54,98,227,0.025) 48%, rgba(255,255,255,0) 100%)',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: { xs: 'flex-start', md: 'center' },
            flexDirection: { xs: 'column', md: 'row' },
            gap: 2.5,
          }}
        >
          {/* Avatar */}
          <Box
            sx={{
              position: 'relative',
              flexShrink: 0,
              mx: { xs: 'auto', md: 0 },
            }}
          >
            <Avatar
              src={photoUrl || undefined}
              alt={student.name}
              sx={{
                width: { xs: 92, sm: 104 },
                height: { xs: 92, sm: 104 },
                borderRadius: 3,
                bgcolor: 'primary.light',
                color: 'primary.dark',
                fontSize: 34,
                fontWeight: 750,
                border: '4px solid',
                borderColor: 'background.paper',
                boxShadow: '0 3px 12px rgba(15, 23, 42, 0.12)',
              }}
            >
              {student.name?.charAt(0)?.toUpperCase()}
            </Avatar>

            {canWrite && (
              <Tooltip title="Change student photo">
                <IconButton
                  component="label"
                  size="small"
                  disabled={photoUploading}
                  aria-label="Upload student photo"
                  sx={{
                    position: 'absolute',
                    right: -7,
                    bottom: -7,
                    width: 34,
                    height: 34,
                    bgcolor: 'background.paper',
                    color: 'primary.main',
                    border: 1,
                    borderColor: 'divider',
                    boxShadow: 1,
                    '&:hover': {
                      bgcolor: 'primary.50',
                    },
                  }}
                >
                  <PhotoCameraOutlinedIcon sx={{ fontSize: 18 }} />

                  <input
                    type="file"
                    hidden
                    accept="image/jpeg,image/png,image/webp"
                    onChange={onPhotoChange}
                  />
                </IconButton>
              </Tooltip>
            )}
          </Box>

          {/* Student identity */}
          <Box
            sx={{
              flex: 1,
              minWidth: 0,
              textAlign: { xs: 'center', md: 'left' },
            }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.25,
                flexWrap: 'wrap',
                justifyContent: {
                  xs: 'center',
                  md: 'flex-start',
                },
              }}
            >
              <Typography
                sx={{
                  fontSize: {
                    xs: 21,
                    sm: 25,
                    md: 27,
                  },
                  lineHeight: 1.25,
                  fontWeight: 750,
                  color: 'text.primary',
                  letterSpacing: '-0.035em',
                  overflowWrap: 'anywhere',
                }}
              >
                {student.name || 'Student'}
              </Typography>

              <Chip
                label={status}
                color={statusColor}
                size="small"
                sx={{
                  height: 25,
                  fontSize: 11,
                  fontWeight: 700,
                  borderRadius: 5,
                }}
              />
            </Box>

            {parentDetails && (
              <Typography
                sx={{
                  mt: 0.75,
                  fontSize: 13,
                  color: 'text.secondary',
                  fontWeight: 500,
                }}
              >
                {parentDetails}
              </Typography>
            )}

            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.75,
                mt: 1.5,
                flexWrap: 'wrap',
                justifyContent: {
                  xs: 'center',
                  md: 'flex-start',
                },
              }}
            >
              <SchoolOutlinedIcon
                sx={{
                  fontSize: 17,
                  color: 'primary.main',
                }}
              />

              <Typography
                sx={{
                  fontSize: 13,
                  fontWeight: 650,
                  color: 'text.primary',
                }}
              >
                {courseName}
              </Typography>

              <Box
                sx={{
                  width: 4,
                  height: 4,
                  borderRadius: '50%',
                  bgcolor: 'text.disabled',
                  mx: 0.5,
                }}
              />

              <Typography
                sx={{
                  fontSize: 13,
                  color: 'text.secondary',
                }}
              >
                Batch: {batch}
              </Typography>
            </Box>

            {photoUploading && (
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  display: 'block',
                  mt: 1,
                }}
              >
                Uploading photo...
              </Typography>
            )}
          </Box>

          {/* Actions */}
          {(canWrite || (canStartTC && onStartTC)) && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                flexWrap: 'wrap',
                justifyContent: {
                  xs: 'center',
                  md: 'flex-end',
                },
                width: {
                  xs: '100%',
                  md: 'auto',
                },
                flexShrink: 0,
              }}
            >
              {canWrite && (
                <Button
                  variant="outlined"
                  color="inherit"
                  onClick={onEdit}
                  startIcon={<EditOutlinedIcon />}
                  sx={{
                    minWidth: 130,
                    height: 40,
                    borderRadius: 5,
                    px: 2,
                    fontSize: 13,
                    fontWeight: 650,
                    borderColor: 'divider',
                    color: 'text.primary',
                    bgcolor: 'background.paper',
                    textTransform: 'none',
                    '&:hover': {
                      borderColor: 'primary.main',
                      color: 'primary.main',
                      bgcolor: 'primary.50',
                    },
                  }}
                >
                  Edit Details
                </Button>
              )}

              {(canStartTC || canWrite) && onStartTC && (
                <Button
                  variant="contained"
                  onClick={onStartTC}
                  endIcon={<ArrowForwardOutlinedIcon />}
                  sx={{
                    minWidth: 174,
                    height: 40,
                    borderRadius: 5,
                    px: 2,
                    fontSize: 13,
                    fontWeight: 650,
                    boxShadow: 'none',
                    textTransform: 'none',
                    '&:hover': {
                      boxShadow: 'none',
                    },
                  }}
                >
                  Start TC Application
                </Button>
              )}

              {canWrite && (
                <Tooltip title="Delete student">
                  <IconButton
                    color="error"
                    onClick={onDelete}
                    aria-label="Delete student"
                    sx={{
                      width: 40,
                      height: 40,
                      border: 1,
                      borderColor: 'divider',
                      borderRadius: 5,
                      bgcolor: 'background.paper',
                      '&:hover': {
                        bgcolor: 'error.light',
                        borderColor: 'error.light',
                      },
                    }}
                  >
                    <DeleteOutlinedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Box>
          )}
        </Box>
      </Box>

      <Divider />

      {/* Academic information */}
      <Box
        sx={{
          px: { xs: 2, sm: 2.5, md: 3 },
          py: 2.5,
        }}
      >
        <Typography
          sx={{
            mb: 1.75,
            fontSize: 13,
            fontWeight: 750,
            color: 'text.primary',
          }}
        >
          Academic Overview
        </Typography>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, minmax(0, 1fr))',
            },
            gap: 1.5,
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              p: 2,
              borderRadius: 2.5,
              bgcolor: 'primary.50',
              border: 1,
              borderColor: 'rgba(54, 98, 227, 0.12)',
              minWidth: 0,
            }}
          >
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                bgcolor: 'background.paper',
                color: 'primary.main',
              }}
            >
              <SchoolOutlinedIcon />
            </Box>

            <Box sx={{ minWidth: 0 }}>
              <Typography
                sx={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: 'text.secondary',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                Course
              </Typography>

              <Typography
                sx={{
                  mt: 0.35,
                  fontSize: 14,
                  fontWeight: 700,
                  color: 'text.primary',
                  overflowWrap: 'anywhere',
                }}
              >
                {courseName}
              </Typography>
            </Box>
          </Box>

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              p: 2,
              borderRadius: 2.5,
              bgcolor: 'rgba(229, 135, 60, 0.08)',
              border: 1,
              borderColor: 'rgba(229, 135, 60, 0.15)',
              minWidth: 0,
            }}
          >
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                bgcolor: 'background.paper',
                color: 'warning.dark',
              }}
            >
              <CalendarMonthOutlinedIcon />
            </Box>

            <Box sx={{ minWidth: 0 }}>
              <Typography
                sx={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: 'text.secondary',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                Academic Batch
              </Typography>

              <Typography
                sx={{
                  mt: 0.35,
                  fontSize: 14,
                  fontWeight: 700,
                  color: 'text.primary',
                  overflowWrap: 'anywhere',
                }}
              >
                {batch}
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>

      <Divider />

      {/* Personal and identification details */}
      <Box
        sx={{
          px: { xs: 2, sm: 2.5, md: 3 },
          py: 2.5,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1,
            mb: 1.75,
          }}
        >
          <Typography
            sx={{
              fontSize: 13,
              fontWeight: 750,
              color: 'text.primary',
            }}
          >
            Personal & Identification Details
          </Typography>

          <Typography
            sx={{
              fontSize: 11,
              color: 'text.secondary',
            }}
          >
            Student information
          </Typography>
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'repeat(2, minmax(0, 1fr))',
              sm: 'repeat(2, minmax(0, 1fr))',
              md: 'repeat(3, minmax(0, 1fr))',
            },
            gap: 1.5,
          }}
        >
          {displayDetails.map((item) => (
            <StudentDetailCard key={item.label} item={item} value={item.value} />
          ))}
        </Box>
      </Box>
    </Paper>
  );
};

export default StudentProfileHeader;
