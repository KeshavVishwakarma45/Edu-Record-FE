import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useAuth } from '@/hooks/useAuth';
import { useNotify } from '@/hooks/useNotify';
import PageHeader from '@/components/PageHeader';

import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  ClickAwayListener,
  Divider,
  FormControlLabel,
  MenuItem,
  Pagination,
  Paper,
  Popper,
  Skeleton,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';

import CameraAltOutlinedIcon from '@mui/icons-material/CameraAltOutlined';
import CheckCircleOutlineOutlinedIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import DrawOutlinedIcon from '@mui/icons-material/DrawOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';

import { handoverApi } from '@/api/handover';
import { studentsApi } from '@/api/students';
import ConfirmDialog from '@/components/ConfirmDialog';
import ErrorState from '@/components/ErrorState';
import FormTextField from '@/components/form/FormTextField';
import { DOCUMENT_STATUS_COLORS, DOCUMENT_STATUSES } from '@/constants/statuses';
import { PERMISSIONS } from '@/constants/permissions';
import { useList } from '@/hooks/useList';
import { useRequest } from '@/hooks/useRequest';

import HandoverHistory from './HandoverHistory';

const MB = 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png'];
const MOBILE_PATTERN = /^[6-9]\d{9}$/;
const todayIso = () => new Date().toISOString().slice(0, 10);
const RELATIONSHIP_OPTIONS = [
  'Father',
  'Mother',
  'Brother',
  'Sister',
  'Guardian',
  'Relative',
  'Other',
];
const EMPTY_RECEIVER = {
  receiverName: '',
  mobile: '',
  relationship: '',
  relationshipOther: '',
  collectionDate: todayIso(),
  collectorAddress: '',
};
const MOBILE_STEPS = ['Documents', 'Receiver', 'Photo', 'Signature'];

/**
 * Converts API values into safe text before rendering.
 * Handles values such as:
 * { pattern: 'Semester', duration: 3 }
 */
const getDisplayText = (value, fallback = 'N/A') => {
  if (value === null || value === undefined || value === '') {
    return fallback;
  }

  if (typeof value === 'string' || typeof value === 'number') {
    return String(value);
  }

  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }

  if (Array.isArray(value)) {
    const result = value
      .map((item) => getDisplayText(item, ''))
      .filter(Boolean)
      .join(', ');

    return result || fallback;
  }

  if (typeof value === 'object') {
    if (value.pattern || value.duration) {
      return (
        [value.pattern, value.duration]
          .filter((item) => item !== null && item !== undefined && item !== '')
          .map((item) => getDisplayText(item, ''))
          .filter(Boolean)
          .join(' · ') || fallback
      );
    }

    const textValue =
      value.name ??
      value.title ??
      value.label ??
      value.courseName ??
      value.documentName ??
      value.value ??
      value.code;

    if (textValue !== undefined && textValue !== null) {
      return getDisplayText(textValue, fallback);
    }
  }

  return fallback;
};

const HandoverPageContent = () => {
  const { selectedInstitute, allInstitutes, can, isSuperAdmin } = useAuth();
  const canIssueHandover = can(PERMISSIONS.HANDOVER_ISSUE) && !isSuperAdmin;
  const notify = useNotify();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const latestStudentId = useRef(null);
  const [searchAnchorEl, setSearchAnchorEl] = useState(null);
  const signatureCanvasRef = useRef(null);
  const isDrawingSignature = useRef(false);
  const videoRef = useRef(null);
  const cameraStreamRef = useRef(null);
  const submissionInProgress = useRef(false);

  const uploadedPhotoId = useRef(null);
  const uploadedSignatureId = useRef(null);

  const [activeTab, setActiveTab] = useState(0);
  const [mobileStep, setMobileStep] = useState(0);
  const [search, setSearch] = useState('');
  const [studentDialogOpen, setStudentDialogOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [alreadyHandedOverInfo, setAlreadyHandedOverInfo] = useState(null);
  const [selectedDocumentIds, setSelectedDocumentIds] = useState([]);
  const [receiverType, setReceiverType] = useState('SELF');
  const [photo, setPhoto] = useState(null);
  const [signedReceipt, setSignedReceipt] = useState(null);
  const [signatureSource, setSignatureSource] = useState(null);
  const [hasDrawnSignature, setHasDrawnSignature] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [pending, setPending] = useState(null);
  const [handoverSubmitting, setHandoverSubmitting] = useState(false);

  const photoPreview = useMemo(() => (photo ? URL.createObjectURL(photo) : ''), [photo]);

  const signedReceiptPreview = useMemo(
    () => (signedReceipt?.type?.startsWith('image/') ? URL.createObjectURL(signedReceipt) : ''),
    [signedReceipt],
  );

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  useEffect(() => {
    return () => {
      if (signedReceiptPreview) URL.revokeObjectURL(signedReceiptPreview);
    };
  }, [signedReceiptPreview]);

  const stopCamera = useCallback(() => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraActive(false);
  }, []);

  useEffect(
    () => () => {
      if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    },
    [],
  );

  // Attach the active MediaStream once the <video> element mounts into the DOM.
  useEffect(() => {
    if (!cameraActive || !cameraStreamRef.current || !videoRef.current) {
      return;
    }
    const video = videoRef.current;
    if (video.srcObject !== cameraStreamRef.current) {
      video.srcObject = cameraStreamRef.current;
    }
    video.play().catch(() => {
      setCameraError('Unable to start live camera preview. Please check browser permissions.');
    });
  }, [cameraActive]);

  const form = useForm({ defaultValues: EMPTY_RECEIVER });
  const receiverName = useWatch({ control: form.control, name: 'receiverName' }) ?? '';
  const receiverMobile = useWatch({ control: form.control, name: 'mobile' }) ?? '';
  const relationship = useWatch({ control: form.control, name: 'relationship' }) ?? '';
  const relationshipOther = useWatch({ control: form.control, name: 'relationshipOther' }) ?? '';
  const collectionDate = useWatch({ control: form.control, name: 'collectionDate' }) ?? '';
  const collectorAddress = useWatch({ control: form.control, name: 'collectorAddress' }) ?? '';

  const listHandoverStudents = useCallback(
    (params) =>
      canIssueHandover ? studentsApi.list(params) : Promise.resolve({ rows: [], total: 0 }),
    [canIssueHandover],
  );

  const {
    rows: studentRows,
    total: studentTotal,
    loading: studentsLoading,
    error: studentsError,
    params: studentParams,
    setParams: setStudentParams,
    reload: reloadStudents,
  } = useList(listHandoverStudents, {
    page: 1,
    limit: 10,
    search: '',
  });

  const studentTotalPages = Math.ceil(studentTotal / studentParams.limit);
  const documentsRequest = useRequest(handoverApi.listStudentDocuments);
  const createRequest = useRequest(handoverApi.submit);

  const availableDocuments = documents.filter(
    (document) => document.status === DOCUMENT_STATUSES.IN_CUSTODY,
  );

  const validMobile = MOBILE_PATTERN.test(String(receiverMobile).trim());
  const isAuthorizedPerson = receiverType === 'AUTHORIZED_PERSON';
  const isAlreadyHandedOver = Boolean(alreadyHandedOverInfo);
  const missing = [];

  if (!selectedStudent) {
    missing.push('select a student');
  } else if (isAlreadyHandedOver) {
    missing.push('handover already completed for this student');
  } else {
    if (selectedDocumentIds.length === 0) {
      missing.push('select at least one document');
    }

    if (!String(receiverName).trim()) {
      missing.push(
        isAuthorizedPerson ? 'enter the authorized person name' : 'enter the receiver name',
      );
    }

    if (isAuthorizedPerson) {
      if (!String(relationship).trim()) {
        missing.push('select the relationship with student');
      } else if (relationship === 'Other' && !String(relationshipOther).trim()) {
        missing.push('specify the relationship');
      }
      if (!String(collectionDate).trim()) {
        missing.push('select the collection date');
      }
      if (!String(collectorAddress).trim()) {
        missing.push('enter the collector address');
      }
    }

    if (!String(receiverMobile).trim()) {
      missing.push('enter the mobile number');
    } else if (!validMobile) {
      missing.push('enter a valid 10-digit mobile number');
    }

    if (!photo) {
      missing.push('capture or upload the receiver photo');
    }

    if (!signedReceipt) {
      missing.push('add the receiver signature or signed receipt');
    }
  }

  const loadDocuments = async (student) => {
    latestStudentId.current = student._id;
    setAlreadyHandedOverInfo(null);

    try {
      const response = await documentsRequest.run(student._id, selectedInstitute.id);

      if (latestStudentId.current === student._id) {
        setDocuments(Array.isArray(response?.documents) ? response.documents : []);
        if (response?.alreadyHandedOver) {
          setAlreadyHandedOverInfo(
            response.existingHandover || {
              receiverName: student.name,
              handoverAt: null,
            },
          );
        }
      }
    } catch {
      // Error is displayed through documentsRequest.error.
    }
  };

  const clearSignatureCanvas = () => {
    const canvas = signatureCanvasRef.current;

    if (canvas) {
      canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    }

    isDrawingSignature.current = false;
    setHasDrawnSignature(false);

    if (signatureSource === 'drawn') {
      uploadedSignatureId.current = null;
      setSignedReceipt(null);
      setSignatureSource(null);
    }
  };

  const resetHandoverFields = () => {
    uploadedPhotoId.current = null;
    uploadedSignatureId.current = null;

    setPhoto(null);
    setSignedReceipt(null);
    setSignatureSource(null);

    clearSignatureCanvas();
    stopCamera();
  };

  const resetPage = () => {
    latestStudentId.current = null;

    resetHandoverFields();

    setSearch('');
    setStudentDialogOpen(false);
    setStudentParams({ page: 1, search: '' });
    setSelectedStudent(null);
    setDocuments([]);
    setAlreadyHandedOverInfo(null);
    setSelectedDocumentIds([]);
    setReceiverType('SELF');
    setMobileStep(0);

    form.reset(EMPTY_RECEIVER);
    setPending(null);
  };

  const handleSearchChange = (event) => {
    const value = event.target.value;

    setSearch(value);
    setStudentDialogOpen(Boolean(value.trim()));

    latestStudentId.current = null;

    resetHandoverFields();

    setSelectedStudent(null);
    setDocuments([]);
    setAlreadyHandedOverInfo(null);
    setSelectedDocumentIds([]);
    setReceiverType('SELF');
    setMobileStep(0);

    form.reset(EMPTY_RECEIVER);
    setStudentParams({ page: 1, search: value.trim() });
  };

  const handleStudentSelection = (student) => {
    if (allInstitutes || !selectedInstitute?.id) {
      notify.error('Please select one institute first');
      return;
    }

    resetHandoverFields();

    setSelectedStudent(student);
    setStudentDialogOpen(false);
    setDocuments([]);
    setAlreadyHandedOverInfo(null);
    setSelectedDocumentIds([]);
    setReceiverType('SELF');
    setMobileStep(0);

    form.reset({
      ...EMPTY_RECEIVER,
      receiverName: getDisplayText(student.name, ''),
      mobile: getDisplayText(student.mobile, ''),
    });

    loadDocuments(student);
  };

  const handleReceiverTypeChange = (nextType) => {
    setReceiverType(nextType);
    if (nextType === 'SELF' && selectedStudent) {
      form.reset({
        ...EMPTY_RECEIVER,
        receiverName: getDisplayText(selectedStudent.name, ''),
        mobile: getDisplayText(selectedStudent.mobile, ''),
      });
    } else if (nextType === 'AUTHORIZED_PERSON') {
      form.reset({
        ...EMPTY_RECEIVER,
        collectionDate: todayIso(),
      });
    }
  };

  const handleDocumentSelection = (documentId) => {
    setSelectedDocumentIds((previous) =>
      previous.includes(documentId)
        ? previous.filter((id) => id !== documentId)
        : [...previous, documentId],
    );
  };

  const handleSelectAll = (event) => {
    setSelectedDocumentIds(
      event.target.checked ? availableDocuments.map((item) => item.documentId) : [],
    );
  };

  const pickFile = (event, { allowPdf = false, onPick }) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) return;

    const isPdf = file.type === 'application/pdf';
    const isWebp = file.type === 'image/webp';

    if (!IMAGE_TYPES.includes(file.type) && !(allowPdf && (isPdf || isWebp))) {
      notify.error(
        allowPdf
          ? 'Only JPG, PNG, WEBP or PDF files are allowed'
          : 'Only JPG or PNG images are allowed',
      );
      return;
    }

    if (file.size > (isPdf ? 5 * MB : 2 * MB)) {
      notify.error(isPdf ? 'PDF must be 5 MB or smaller' : 'Image must be 2 MB or smaller');
      return;
    }

    onPick(file);
  };

  const startCamera = async () => {
    if (!selectedStudent) return;

    if (!window.isSecureContext) {
      setCameraError(
        'Camera access requires a secure HTTPS connection (or localhost). Please open the site over HTTPS or upload a photo instead.',
      );
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Camera access is not supported by this browser. Please upload a photo instead.',
      );
      return;
    }

    try {
      stopCamera();
      setCameraError('');

      if (navigator.mediaDevices.enumerateDevices) {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const hasCamera = devices.some((device) => device.kind === 'videoinput');
        if (!hasCamera) {
          setCameraError(
            'No camera device was detected on this device. Please connect a camera or upload a photo instead.',
          );
          return;
        }
      }

      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        });
      } catch (constraintError) {
        if (constraintError?.name === 'OverconstrainedError') {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: true,
          });
        } else {
          throw constraintError;
        }
      }

      cameraStreamRef.current = stream;
      setCameraActive(true);
    } catch (error) {
      if (error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError') {
        setCameraError(
          'Camera permission was denied. Please allow camera access in your browser settings or upload a photo instead.',
        );
      } else if (error?.name === 'NotFoundError' || error?.name === 'DevicesNotFoundError') {
        setCameraError('No camera device found. Please upload a photo instead.');
      } else if (error?.name === 'NotReadableError' || error?.name === 'TrackStartError') {
        setCameraError(
          'Camera is currently in use by another application. Close the other app and try again.',
        );
      } else {
        setCameraError('Unable to open the camera. Please upload a photo instead.');
      }
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;

    if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      notify.error('Camera is not ready yet. Please wait a moment and try again.');
      return;
    }

    const maxDimension = 1280;
    const scale = Math.min(1, maxDimension / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);

    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          notify.error('Could not capture the photo. Please try again.');
          return;
        }

        if (blob.size > 2 * MB) {
          notify.error(
            'Captured photo is larger than 2 MB. Please try again or upload a smaller image.',
          );
          return;
        }

        uploadedPhotoId.current = null;

        setPhoto(
          new File([blob], `receiver-photo-${Date.now()}.jpg`, {
            type: 'image/jpeg',
          }),
        );

        stopCamera();
        notify.success('Receiver photo captured.');
      },
      'image/jpeg',
      0.85,
    );
  };

  const getSignaturePosition = (event, canvas) => {
    const rect = canvas.getBoundingClientRect();

    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleSignaturePointerDown = (event) => {
    if (!selectedStudent) return;

    event.preventDefault();

    const canvas = signatureCanvasRef.current;
    const context = canvas?.getContext('2d');

    if (!canvas || !context) return;

    const position = getSignaturePosition(event, canvas);

    canvas.setPointerCapture(event.pointerId);

    context.beginPath();
    context.moveTo(position.x, position.y);
    context.lineWidth = 3;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.strokeStyle = '#171717';

    isDrawingSignature.current = true;
    setHasDrawnSignature(true);
  };

  const handleSignaturePointerMove = (event) => {
    if (!isDrawingSignature.current) return;

    event.preventDefault();

    const canvas = signatureCanvasRef.current;
    const context = canvas?.getContext('2d');

    if (!canvas || !context) return;

    const position = getSignaturePosition(event, canvas);

    context.lineTo(position.x, position.y);
    context.stroke();
  };

  const handleSignaturePointerUp = () => {
    isDrawingSignature.current = false;
  };

  const saveDrawnSignature = () => {
    if (!hasDrawnSignature) {
      notify.error('Please draw the receiver signature first.');
      return;
    }

    const canvas = signatureCanvasRef.current;
    if (!canvas) return;

    canvas.toBlob((blob) => {
      if (!blob) {
        notify.error('Could not generate the signature image.');
        return;
      }

      if (blob.size > 2 * MB) {
        notify.error('Signature image is too large. Please clear and sign again.');
        return;
      }

      uploadedSignatureId.current = null;

      setSignedReceipt(
        new File([blob], `receiver-signature-${Date.now()}.png`, {
          type: 'image/png',
        }),
      );

      setSignatureSource('drawn');
      notify.success('Signature captured successfully.');
    }, 'image/png');
  };

  const handleConfirm = async () => {
    if (submissionInProgress.current || !pending || !selectedStudent) return;

    if (allInstitutes || !selectedInstitute?.id) {
      notify.error('Please select one institute first');
      return;
    }

    submissionInProgress.current = true;
    setHandoverSubmitting(true);

    try {
      if (!photo || !signedReceipt) {
        throw new Error('Please add the receiver photo and signature or signed receipt.');
      }

      if (!canIssueHandover) {
        throw new Error('You have view-only access to hand-over records.');
      }

      if (!uploadedPhotoId.current) {
        const photoResponse = await handoverApi.uploadReceiverPhoto(
          selectedStudent._id,
          photo,
          selectedInstitute.id,
        );

        if (!photoResponse?.fileId) {
          throw new Error('Receiver photo upload failed. File ID not received.');
        }

        uploadedPhotoId.current = photoResponse.fileId;
      }

      if (!uploadedSignatureId.current) {
        const signatureResponse = await handoverApi.uploadSignature(
          selectedStudent._id,
          signedReceipt,
          selectedInstitute.id,
        );

        if (!signatureResponse?.fileId) {
          throw new Error('Signature upload failed. File ID not received.');
        }

        uploadedSignatureId.current = signatureResponse.fileId;
      }

      const handoverData = {
        studentId: selectedStudent._id,
        documentIds: selectedDocumentIds,
        receiverType,
        receiverName: pending.receiverName.trim(),
        receiverMobile: pending.mobile.trim(),
        isTcHandover: true,
        ...(receiverType === 'AUTHORIZED_PERSON'
          ? {
              relationship:
                pending.relationship === 'Other'
                  ? String(pending.relationshipOther ?? '').trim()
                  : String(pending.relationship ?? '').trim(),
              collectionDate: pending.collectionDate,
              collectorAddress: String(pending.collectorAddress ?? '').trim(),
            }
          : {}),
        receiverPhotoId: uploadedPhotoId.current,
        signedReceiptId: uploadedSignatureId.current,
      };

      await createRequest.run(handoverData, selectedInstitute.id);

      notify.success('Hand-over completed');
      resetPage();
    } catch (error) {
      notify.error(error);
    } finally {
      submissionInProgress.current = false;
      setHandoverSubmitting(false);
    }
  };

  const canMoveToNextStep = () => {
    if (mobileStep === 0) {
      return Boolean(selectedStudent && selectedDocumentIds.length > 0);
    }

    if (mobileStep === 1) {
      return Boolean(receiverName.trim() && validMobile);
    }

    if (mobileStep === 2) {
      return Boolean(photo);
    }

    return Boolean(signedReceipt);
  };

  const goNext = () => {
    if (!canMoveToNextStep()) {
      const messages = [
        'Select a student and at least one document to continue.',
        'Enter the receiver name and a valid 10-digit mobile number.',
        'Capture or upload the receiver photo to continue.',
        'Draw a signature or upload a signed receipt.',
      ];

      notify.error(messages[mobileStep]);
      return;
    }

    setMobileStep((step) => Math.min(step + 1, MOBILE_STEPS.length - 1));
  };

  const studentSearch = (
    <Box ref={setSearchAnchorEl}>
      <TextField
        fullWidth
        size="small"
        label="Search student"
        placeholder="Name, scholar number, enrollment number or mobile"
        value={search}
        onChange={handleSearchChange}
        onFocus={() => {
          if (search.trim() && !selectedStudent) {
            setStudentDialogOpen(true);
          }
        }}
      />
    </Box>
  );

  const studentDropdown = (
    <Popper
      open={studentDialogOpen}
      anchorEl={searchAnchorEl}
      placement="bottom-start"
      modifiers={[
        { name: 'offset', options: { offset: [0, 6] } },
        { name: 'flip', enabled: true },
        { name: 'preventOverflow', options: { padding: 16 } },
      ]}
      sx={{
        zIndex: (muiTheme) => muiTheme.zIndex.modal,
        width: searchAnchorEl?.clientWidth || 'auto',
        maxWidth: 760,
      }}
    >
      <ClickAwayListener
        onClickAway={(event) => {
          if (searchAnchorEl?.contains(event.target)) return;
          setStudentDialogOpen(false);
        }}
      >
        <Paper
          elevation={8}
          sx={{
            border: '1px solid',
            borderColor: 'divider',
            overflow: 'hidden',
          }}
        >
          <Box sx={{ px: 1.5, py: 1 }}>
            <Typography variant="subtitle2" fontWeight={700}>
              Search results
            </Typography>

            <Typography variant="caption" color="text.secondary">
              {studentsLoading ? 'Searching students...' : `${studentTotal} students found`}
            </Typography>
          </Box>

          <Divider />

          <Box sx={{ p: 1 }}>
            {studentsLoading ? (
              <Stack spacing={1}>
                <Skeleton variant="rounded" height={52} />
                <Skeleton variant="rounded" height={52} />
              </Stack>
            ) : studentsError ? (
              <ErrorState error={studentsError} onRetry={reloadStudents} />
            ) : studentRows.length ? (
              <>
                <Stack spacing={0.75} sx={{ maxHeight: 300, overflowY: 'auto' }}>
                  {studentRows.map((student) => (
                    <Button
                      key={student._id}
                      fullWidth
                      onClick={() => handleStudentSelection(student)}
                      sx={{
                        justifyContent: 'flex-start',
                        alignItems: 'flex-start',
                        textAlign: 'left',
                        textTransform: 'none',
                        border: '1px solid',
                        borderColor: 'divider',
                        height: 'auto',
                        minHeight: 76,
                        flexShrink: 0,
                        whiteSpace: 'normal',
                        px: 1.5,
                        py: 1.25,
                        '&:hover': {
                          borderColor: 'primary.main',
                          backgroundColor: 'action.hover',
                        },
                      }}
                    >
                      <Box
                        sx={{
                          width: '100%',
                          minWidth: 0,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'flex-start',
                          gap: 0.35,
                        }}
                      >
                        <Typography
                          variant="body2"
                          fontWeight={750}
                          sx={{
                            width: '100%',
                            whiteSpace: 'normal',
                            overflowWrap: 'anywhere',
                            wordBreak: 'break-word',
                            lineHeight: 1.4,
                          }}
                        >
                          {getDisplayText(student.name, 'Unnamed student')}
                        </Typography>

                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{
                            display: 'block',
                            width: '100%',
                            whiteSpace: 'normal',
                            overflowWrap: 'anywhere',
                            wordBreak: 'break-word',
                            lineHeight: 1.5,
                          }}
                        >
                          Scholar No: {getDisplayText(student.scholarNo)} · Enrollment:{' '}
                          {getDisplayText(student.enrollmentNo)}
                        </Typography>

                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{
                            display: 'block',
                            width: '100%',
                            whiteSpace: 'normal',
                            overflowWrap: 'anywhere',
                            wordBreak: 'break-word',
                            lineHeight: 1.5,
                          }}
                        >
                          Roll No: {getDisplayText(student.rollNo)} · Mobile:{' '}
                          {getDisplayText(student.mobile)}
                        </Typography>
                      </Box>
                    </Button>
                  ))}
                </Stack>

                {studentTotalPages > 1 && (
                  <Pagination
                    count={studentTotalPages}
                    page={studentParams.page}
                    onChange={(_event, page) => setStudentParams({ page })}
                    size="small"
                    color="primary"
                    sx={{
                      display: 'flex',
                      justifyContent: 'center',
                      mt: 1,
                    }}
                  />
                )}
              </>
            ) : (
              <Alert severity="warning">No students found for this search.</Alert>
            )}
          </Box>
        </Paper>
      </ClickAwayListener>
    </Popper>
  );

  const sectionTitle = (number, title, icon, extra = null) => (
    <Stack
      direction="row"
      sx={{
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        columnGap: 1.5,
        rowGap: 1,
        mb: 2,
        width: '100%',
      }}
    >
      <Stack
        direction="row"
        spacing={1}
        sx={{
          alignItems: 'center',
          flex: 1,
          minWidth: 0,
        }}
      >
        <Box
          sx={{
            width: 28,
            height: 28,
            minWidth: 28,
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'primary.50',
            color: 'primary.main',
            fontSize: 13,
            fontWeight: 800,
          }}
        >
          {number}
        </Box>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            flexShrink: 0,
            color: 'primary.main',
          }}
        >
          {icon}
        </Box>

        <Typography
          variant="subtitle1"
          fontWeight={750}
          sx={{
            minWidth: 0,
            lineHeight: 1.35,
            overflowWrap: 'anywhere',
          }}
        >
          {title}
        </Typography>
      </Stack>

      {extra && <Box sx={{ flexShrink: 0 }}>{extra}</Box>}
    </Stack>
  );

  const documentsSection = (
    <Paper
      variant="outlined"
      sx={{
        p: { xs: 2, sm: 2.5 },
        borderRadius: 2,
      }}
    >
      {sectionTitle(
        1,
        'Documents',
        <DescriptionOutlinedIcon color="primary" fontSize="small" />,
        <Chip
          size="small"
          variant="outlined"
          color="primary"
          label={`${selectedDocumentIds.length} selected`}
        />,
      )}

      {!selectedStudent ? (
        <Alert severity="info">
          Search and select a student to see documents currently in custody.
        </Alert>
      ) : isAlreadyHandedOver ? (
        <Alert severity="error">
          TC documents have already been handed over for this student
          {alreadyHandedOverInfo?.receiverName
            ? ` (Collected by: ${alreadyHandedOverInfo.receiverName})`
            : ''}
          . Duplicate handover is not allowed.
        </Alert>
      ) : documentsRequest.loading ? (
        <Stack spacing={1}>
          <Skeleton variant="rounded" height={58} />
          <Skeleton variant="rounded" height={58} />
        </Stack>
      ) : documentsRequest.error ? (
        <ErrorState error={documentsRequest.error} onRetry={() => loadDocuments(selectedStudent)} />
      ) : availableDocuments.length === 0 ? (
        <Alert severity="info">This student has no documents in custody to hand over.</Alert>
      ) : (
        <>
          <FormControlLabel
            control={
              <Checkbox
                checked={selectedDocumentIds.length === availableDocuments.length}
                indeterminate={
                  selectedDocumentIds.length > 0 &&
                  selectedDocumentIds.length < availableDocuments.length
                }
                onChange={handleSelectAll}
                disabled={!selectedStudent}
              />
            }
            label={
              <Typography variant="body2" fontWeight={600}>
                Select all documents
              </Typography>
            }
          />

          <Stack spacing={1}>
            {availableDocuments.map((document) => {
              const statusText = getDisplayText(document.status, 'Unknown');
              const statusColor = DOCUMENT_STATUS_COLORS[statusText] || 'default';

              return (
                <Paper
                  key={document.documentId}
                  variant="outlined"
                  sx={{
                    p: 1.5,
                    bgcolor: selectedDocumentIds.includes(document.documentId)
                      ? 'primary.50'
                      : 'background.paper',
                    borderColor: selectedDocumentIds.includes(document.documentId)
                      ? 'primary.main'
                      : 'divider',
                  }}
                >
                  <FormControlLabel
                    sx={{
                      m: 0,
                      width: '100%',
                      alignItems: 'flex-start',
                      '& .MuiFormControlLabel-label': {
                        flex: 1,
                        minWidth: 0,
                      },
                    }}
                    control={
                      <Checkbox
                        checked={selectedDocumentIds.includes(document.documentId)}
                        onChange={() => handleDocumentSelection(document.documentId)}
                        sx={{ pt: 0 }}
                      />
                    }
                    label={
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" fontWeight={700}>
                          {getDisplayText(
                            document.documentName || document.documentType,
                            'Document',
                          )}
                        </Typography>

                        <Typography variant="caption" color="text.secondary" display="block">
                          {getDisplayText(document.documentType)}
                          {document.academicYear
                            ? ` · ${getDisplayText(document.academicYear)}`
                            : ''}
                        </Typography>

                        <Typography variant="caption" color="text.secondary" display="block">
                          {getDisplayText(
                            document.location || document.storageLocation,
                            'Storage location not available',
                          )}
                        </Typography>
                      </Box>
                    }
                  />

                  <Box sx={{ pl: 4.5, mt: 0.25 }}>
                    <Chip label={statusText} color={statusColor} variant="outlined" size="small" />
                  </Box>
                </Paper>
              );
            })}
          </Stack>
        </>
      )}
    </Paper>
  );

  const receiverSection = (
    <Paper
      variant="outlined"
      sx={{
        p: { xs: 2, sm: 2.5 },
        borderRadius: 2,
      }}
    >
      {sectionTitle(
        2,
        'Who is collecting?',
        <PersonOutlineOutlinedIcon color="primary" fontSize="small" />,
      )}

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mb: 1.5, width: '100%' }}>
        <Button
          fullWidth
          variant={receiverType === 'SELF' ? 'contained' : 'outlined'}
          color="primary"
          disabled={!selectedStudent || isAlreadyHandedOver}
          startIcon={receiverType === 'SELF' ? <CheckCircleOutlineOutlinedIcon /> : null}
          onClick={() => handleReceiverTypeChange('SELF')}
          sx={{
            minHeight: 42,
            justifyContent: 'center',
            textTransform: 'none',
            fontWeight: 600,
          }}
        >
          Self Only
        </Button>

        <Button
          fullWidth
          variant={receiverType === 'AUTHORIZED_PERSON' ? 'contained' : 'outlined'}
          color="primary"
          disabled={!selectedStudent || isAlreadyHandedOver}
          startIcon={
            receiverType === 'AUTHORIZED_PERSON' ? <CheckCircleOutlineOutlinedIcon /> : null
          }
          onClick={() => handleReceiverTypeChange('AUTHORIZED_PERSON')}
          sx={{
            minHeight: 42,
            justifyContent: 'center',
            textTransform: 'none',
            fontWeight: 600,
          }}
        >
          Authorized Person
        </Button>
      </Stack>

      <Stack spacing={1.5}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <FormTextField
            name="receiverName"
            label={isAuthorizedPerson ? 'Authorized Person Name' : 'Student Name'}
            size="small"
            fullWidth
            disabled={!selectedStudent || isAlreadyHandedOver}
            rules={{
              required: 'Enter the receiver name',
              validate: (value) => Boolean(String(value ?? '').trim()) || 'Enter the receiver name',
            }}
          />

          <FormTextField
            name="mobile"
            label={isAuthorizedPerson ? 'Authorized Person Mobile' : 'Student Mobile Number'}
            type="tel"
            size="small"
            fullWidth
            disabled={!selectedStudent || isAlreadyHandedOver}
            rules={{
              required: 'Enter the mobile number',
              validate: (value) => {
                const mobile = String(value ?? '').trim();

                if (!mobile) return 'Enter the mobile number';

                return MOBILE_PATTERN.test(mobile) || 'Enter a valid 10-digit mobile number';
              },
            }}
          />
        </Stack>

        {isAuthorizedPerson && (
          <>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField
                select
                size="small"
                fullWidth
                label="Relationship with Student"
                value={relationship}
                disabled={!selectedStudent || isAlreadyHandedOver}
                onChange={(event) => form.setValue('relationship', event.target.value)}
              >
                <MenuItem value="">Select Relationship</MenuItem>
                {RELATIONSHIP_OPTIONS.map((option) => (
                  <MenuItem key={option} value={option}>
                    {option}
                  </MenuItem>
                ))}
              </TextField>

              <FormTextField
                name="collectionDate"
                label="Collection Date"
                type="date"
                size="small"
                fullWidth
                disabled={!selectedStudent || isAlreadyHandedOver}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Stack>

            {relationship === 'Other' && (
              <FormTextField
                name="relationshipOther"
                label="Specify Relationship"
                size="small"
                fullWidth
                disabled={!selectedStudent || isAlreadyHandedOver}
                rules={{
                  validate: (value) =>
                    relationship !== 'Other' ||
                    Boolean(String(value ?? '').trim()) ||
                    'Please specify the relationship',
                }}
              />
            )}

            <FormTextField
              name="collectorAddress"
              label="Authorized Person Address"
              size="small"
              fullWidth
              multiline
              minRows={2}
              disabled={!selectedStudent || isAlreadyHandedOver}
              rules={{
                validate: (value) =>
                  !isAuthorizedPerson ||
                  Boolean(String(value ?? '').trim()) ||
                  'Enter the collector address',
              }}
            />
          </>
        )}
      </Stack>
    </Paper>
  );

  const photoSection = (
    <Paper
      variant="outlined"
      sx={{
        p: { xs: 2, sm: 2.5 },
        borderRadius: 2,
      }}
    >
      {sectionTitle(
        3,
        'Photo with the documents',
        <CameraAltOutlinedIcon color="primary" fontSize="small" />,
        <Chip label="Required" size="small" color="warning" variant="outlined" />,
      )}

      <Box
        sx={{
          position: 'relative',
          width: '100%',
          aspectRatio: { xs: '4 / 3', md: '16 / 10' },
          minHeight: { xs: 220, md: 250 },
          bgcolor: '#090d1d',
          borderRadius: 2,
          overflow: 'hidden',
          display: 'grid',
          placeItems: 'center',
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        {cameraActive ? (
          <Box
            component="video"
            ref={videoRef}
            autoPlay
            playsInline
            muted
            sx={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
          />
        ) : photoPreview ? (
          <Box
            component="img"
            src={photoPreview}
            alt="Receiver holding documents"
            sx={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              bgcolor: '#090d1d',
            }}
          />
        ) : (
          <Box
            sx={{
              textAlign: 'center',
              px: 3,
              color: 'common.white',
            }}
          >
            <PhotoCameraOutlinedIcon
              sx={{
                fontSize: 38,
                mb: 1,
                opacity: 0.9,
              }}
            />

            <Typography variant="body2" fontWeight={600}>
              Live camera · ask the receiver to hold the documents in view
            </Typography>
          </Box>
        )}

        <Box
          sx={{
            position: 'absolute',
            inset: 14,
            border: '1px dashed rgba(255,255,255,0.55)',
            borderRadius: 1.5,
            pointerEvents: 'none',
          }}
        />
      </Box>

      {cameraError && (
        <Alert severity="warning" sx={{ mt: 1.5 }}>
          {cameraError}
        </Alert>
      )}

      <Stack
        direction="row"
        spacing={1}
        sx={{
          mt: 1.5,
          flexWrap: 'wrap',
        }}
      >
        {cameraActive ? (
          <>
            <Button variant="contained" onClick={capturePhoto} disabled={!selectedStudent}>
              Capture photo
            </Button>

            <Button variant="outlined" onClick={stopCamera}>
              Cancel camera
            </Button>
          </>
        ) : (
          <Button
            variant="contained"
            startIcon={<PhotoCameraOutlinedIcon />}
            onClick={startCamera}
            disabled={!selectedStudent}
          >
            {photo ? 'Retake photo' : 'Open camera'}
          </Button>
        )}

        <Button
          variant="outlined"
          component="label"
          startIcon={<UploadFileOutlinedIcon />}
          disabled={!selectedStudent}
        >
          Upload instead
          <input
            hidden
            type="file"
            accept="image/jpeg,image/png"
            onChange={(event) =>
              pickFile(event, {
                onPick: (file) => {
                  stopCamera();
                  uploadedPhotoId.current = null;
                  setPhoto(file);
                },
              })
            }
          />
        </Button>

        {photo && (
          <Button
            color="error"
            variant="text"
            onClick={() => {
              uploadedPhotoId.current = null;
              setPhoto(null);
            }}
          >
            Remove photo
          </Button>
        )}
      </Stack>

      <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
        Keep the receiver&apos;s face and all selected documents inside the frame. JPG or PNG, up to
        2 MB.
      </Typography>
    </Paper>
  );

  const signatureSection = (
    <Paper
      variant="outlined"
      sx={{
        p: { xs: 2, sm: 2.5 },
        borderRadius: 2,
      }}
    >
      {sectionTitle(
        4,
        'Signature',
        <DrawOutlinedIcon color="primary" fontSize="small" />,
        <Button
          size="small"
          color="inherit"
          disabled={!hasDrawnSignature}
          onClick={clearSignatureCanvas}
        >
          Clear
        </Button>,
      )}

      <Box
        component="canvas"
        ref={signatureCanvasRef}
        width={720}
        height={190}
        onPointerDown={handleSignaturePointerDown}
        onPointerMove={handleSignaturePointerMove}
        onPointerUp={handleSignaturePointerUp}
        onPointerCancel={handleSignaturePointerUp}
        onPointerLeave={handleSignaturePointerUp}
        sx={{
          display: 'block',
          width: '100%',
          height: { xs: 150, md: 170 },
          bgcolor: '#fffdf8',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 1.5,
          cursor: selectedStudent ? 'crosshair' : 'not-allowed',
          touchAction: 'none',
          opacity: selectedStudent ? 1 : 0.65,
        }}
      />

      <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
        Sign with a finger or mouse, or upload a signed paper receipt.
      </Typography>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 1.5 }}>
        <Button
          variant="contained"
          disabled={!selectedStudent || !hasDrawnSignature}
          onClick={saveDrawnSignature}
        >
          Use signature
        </Button>

        <Button variant="outlined" component="label" disabled={!selectedStudent}>
          Upload signed receipt
          <input
            hidden
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={(event) =>
              pickFile(event, {
                allowPdf: true,
                onPick: (file) => {
                  uploadedSignatureId.current = null;
                  clearSignatureCanvas();
                  setSignedReceipt(file);
                  setSignatureSource('upload');
                },
              })
            }
          />
        </Button>

        {signedReceipt && (
          <Button
            color="error"
            variant="text"
            onClick={() => {
              uploadedSignatureId.current = null;
              setSignedReceipt(null);
              setSignatureSource(null);
              clearSignatureCanvas();
            }}
          >
            Remove
          </Button>
        )}
      </Stack>

      {signedReceipt && (
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{
            mt: 1.5,
            minWidth: 0,
            alignItems: { xs: 'flex-start', sm: 'center' },
          }}
        >
          {signedReceiptPreview ? (
            <Box
              component="img"
              src={signedReceiptPreview}
              alt="Signature or signed receipt preview"
              sx={{
                width: 120,
                height: 64,
                objectFit: 'contain',
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 1,
                bgcolor: '#fff',
              }}
            />
          ) : (
            <Chip label="PDF receipt selected" color="primary" variant="outlined" />
          )}

          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" fontWeight={600}>
              {signatureSource === 'drawn' ? 'Drawn signature' : 'Signed receipt uploaded'}
            </Typography>

            <Typography variant="caption" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
              {signedReceipt.name}
            </Typography>
          </Box>
        </Stack>
      )}

      <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
        Image up to 2 MB or PDF up to 5 MB.
      </Typography>
    </Paper>
  );

  const studentDetails = (
    <Paper
      variant="outlined"
      sx={{
        p: { xs: 2, sm: 2.5 },
        borderRadius: 2,
        mb: 2,
      }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{ alignItems: { xs: 'stretch', sm: 'center' } }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="caption" color="text.secondary">
            Student
          </Typography>

          {selectedStudent ? (
            <>
              <Typography variant="subtitle1" fontWeight={750}>
                {getDisplayText(selectedStudent.name, 'Unnamed student')}
              </Typography>

              <Typography variant="caption" color="text.secondary">
                Scholar no. {getDisplayText(selectedStudent.scholarNo)} ·{' '}
                {getDisplayText(
                  selectedStudent.course || selectedStudent.program,
                  'Course not available',
                )}
                {selectedStudent.academicYear
                  ? ` · ${getDisplayText(selectedStudent.academicYear)}`
                  : ''}
              </Typography>
            </>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Search and select a student to begin.
            </Typography>
          )}
        </Box>

        <Box
          sx={{
            width: { xs: '100%', sm: 390 },
            position: 'relative',
          }}
        >
          {studentSearch}
        </Box>
      </Stack>
    </Paper>
  );

  const summaryBar = (
    <Paper
      elevation={5}
      sx={{
        position: 'sticky',
        bottom: 0,
        zIndex: 5,
        mt: 2,
        p: { xs: 1.5, sm: 2 },
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        bgcolor: 'background.paper',
      }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{ alignItems: { sm: 'center' } }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            variant="body2"
            fontWeight={750}
            sx={{
              overflowWrap: 'anywhere',
              lineHeight: 1.5,
            }}
          >
            {selectedDocumentIds.length} document
            {selectedDocumentIds.length === 1 ? '' : 's'} →{' '}
            {receiverName.trim() || getDisplayText(selectedStudent?.name, 'Select a receiver')}
            {selectedStudent && ' (self)'}
          </Typography>

          <Typography
            variant="caption"
            color="text.secondary"
            sx={{
              display: 'block',
              overflowWrap: 'anywhere',
              lineHeight: 1.5,
            }}
          >
            {selectedDocumentIds.length
              ? availableDocuments
                  .filter((item) => selectedDocumentIds.includes(item.documentId))
                  .map((item) => getDisplayText(item.documentName || item.documentType, 'Document'))
                  .join(' · ')
              : 'Select the documents to hand over.'}
          </Typography>

          {missing.length > 0 && (
            <Typography
              variant="caption"
              color="error"
              display="block"
              sx={{
                mt: 0.5,
                overflowWrap: 'anywhere',
              }}
            >
              Please complete: {missing.join(', ')}.
            </Typography>
          )}
        </Box>

        {isMobile ? (
          <Stack direction="row" spacing={1}>
            {mobileStep > 0 && (
              <Button
                variant="outlined"
                fullWidth
                onClick={() => setMobileStep((step) => step - 1)}
              >
                Back
              </Button>
            )}

            {mobileStep < MOBILE_STEPS.length - 1 ? (
              <Button fullWidth variant="contained" onClick={goNext}>
                Next: {MOBILE_STEPS[mobileStep + 1].toLowerCase()}
              </Button>
            ) : (
              <Button
                fullWidth
                variant="contained"
                disabled={missing.length > 0}
                onClick={form.handleSubmit(setPending)}
              >
                Complete hand-over
              </Button>
            )}
          </Stack>
        ) : (
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" color="inherit" onClick={resetPage}>
              Cancel
            </Button>

            <Button
              variant="contained"
              disabled={missing.length > 0}
              onClick={form.handleSubmit(setPending)}
            >
              Complete hand-over
            </Button>
          </Stack>
        )}
      </Stack>
    </Paper>
  );

  const mobileContent = (
    <Stack spacing={2}>
      {mobileStep === 0 && documentsSection}
      {mobileStep === 1 && receiverSection}
      {mobileStep === 2 && photoSection}
      {mobileStep === 3 && signatureSection}
    </Stack>
  );

  return (
    <FormProvider {...form}>
      <Box sx={{ pb: 2 }}>
        <PageHeader
          title="Hand over documents"
          subtitle={
            selectedStudent
              ? `${getDisplayText(selectedStudent.name, 'Unnamed student')} · Scholar no. ${getDisplayText(selectedStudent.scholarNo)}`
              : 'Select a student and record the document hand-over.'
          }
          actions={
            <Chip label={getDisplayText(selectedInstitute?.name, 'Institute')} variant="outlined" />
          }
        />

        <Paper sx={{ mb: 2, borderRadius: 2 }}>
          <Tabs
            value={canIssueHandover ? activeTab : 0}
            onChange={(_event, value) => setActiveTab(value)}
            aria-label="Handover sections"
          >
            {canIssueHandover && <Tab label="Hand-over form" />}
            <Tab label="Handover history" />
          </Tabs>
        </Paper>

        {activeTab === 0 && canIssueHandover ? (
          <>
            {studentDetails}

            {isMobile ? (
              <>
                <Stack direction="row" spacing={0.5} sx={{ mb: 2 }}>
                  {MOBILE_STEPS.map((step, index) => (
                    <Box key={step} sx={{ flex: 1 }}>
                      <Box
                        sx={{
                          height: 5,
                          borderRadius: 5,
                          bgcolor:
                            index <= mobileStep ? 'primary.main' : 'action.disabledBackground',
                        }}
                      />

                      <Typography
                        variant="caption"
                        color={index === mobileStep ? 'primary.main' : 'text.secondary'}
                        fontWeight={index === mobileStep ? 750 : 500}
                      >
                        {index + 1}. {step}
                      </Typography>
                    </Box>
                  ))}
                </Stack>

                <Typography variant="subtitle2" color="primary" sx={{ mb: 1 }}>
                  Step {mobileStep + 1} of 4 · {MOBILE_STEPS[mobileStep]}
                </Typography>

                {mobileContent}
              </>
            ) : (
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    md: 'minmax(0, 1fr)',
                    lg: 'minmax(0, 1fr) minmax(0, 1fr)',
                  },
                  gap: 2,
                  alignItems: 'start',
                }}
              >
                <Stack spacing={2}>
                  {documentsSection}
                  {receiverSection}
                </Stack>

                <Stack spacing={2}>
                  {photoSection}
                  {signatureSection}
                </Stack>
              </Box>
            )}

            {summaryBar}
          </>
        ) : (
          <HandoverHistory />
        )}

        <ConfirmDialog
          open={Boolean(pending)}
          title="Complete hand-over?"
          message={`Hand over ${selectedDocumentIds.length} document(s) of ${getDisplayText(
            selectedStudent?.name,
            '',
          )} to ${pending?.receiverName?.trim() ?? ''}? This cannot be undone.`}
          confirmLabel="Complete hand-over"
          loading={handoverSubmitting}
          onConfirm={handleConfirm}
          onClose={() => setPending(null)}
        />

        {studentDropdown}
      </Box>
    </FormProvider>
  );
};

const HandoverPage = () => {
  const { selectedInstitute } = useAuth();

  return <HandoverPageContent key={selectedInstitute?.id ?? 'no-institute'} />;
};

export default HandoverPage;
