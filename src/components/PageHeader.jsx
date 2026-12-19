import { Link as RouterLink } from 'react-router-dom';
import { Box, Breadcrumbs, Button, Link, Stack, Typography } from '@mui/material';
import ArrowBackOutlinedIcon from '@mui/icons-material/ArrowBackOutlined';

export default function PageHeader({ title, subtitle, breadcrumbs, actions, backTo }) {
  return (
    <Box
      component="header"
      sx={{
        mb: 3,
        pb: 2.5,
        width: '100%',
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={{ xs: 2, md: 3 }}
        sx={{
          width: '100%',
          justifyContent: 'space-between',
          alignItems: { xs: 'stretch', md: 'flex-end' },
        }}
      >
        <Box
          sx={{
            minWidth: 0,
            flex: '1 1 auto',
          }}
        >
          {backTo && (
            <Button
              component={RouterLink}
              to={backTo}
              startIcon={<ArrowBackOutlinedIcon />}
              variant="text"
              size="small"
              sx={{
                mb: 1,
                ml: -1,
                minHeight: 32,
                color: 'text.secondary',
                '&:hover': {
                  color: 'primary.main',
                  backgroundColor: 'action.hover',
                },
              }}
            >
              Back
            </Button>
          )}

          {breadcrumbs?.length > 0 && (
            <Breadcrumbs
              aria-label="Breadcrumb"
              sx={{
                mb: 1,
                '& .MuiBreadcrumbs-ol': {
                  flexWrap: 'wrap',
                },
                '& .MuiBreadcrumbs-separator': {
                  color: 'text.disabled',
                  mx: 0.75,
                },
              }}
            >
              {breadcrumbs.map((crumb) =>
                crumb.to ? (
                  <Link
                    key={crumb.label}
                    component={RouterLink}
                    to={crumb.to}
                    underline="hover"
                    sx={{
                      color: 'text.secondary',
                      fontSize: 12,
                      fontWeight: 500,
                      '&:hover': {
                        color: 'primary.main',
                      },
                    }}
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <Typography
                    key={crumb.label}
                    sx={{
                      color: 'text.primary',
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    {crumb.label}
                  </Typography>
                ),
              )}
            </Breadcrumbs>
          )}

          <Typography
            variant="h5"
            component="h1"
            sx={{
              position: 'relative',
              pl: 1.5,
              fontSize: { xs: 22, sm: 25 },
              fontWeight: 700,
              lineHeight: 1.3,
              letterSpacing: '-0.03em',
              color: 'text.primary',
              overflowWrap: 'anywhere',
              '&::before': {
                content: '""',
                position: 'absolute',
                left: 0,
                top: '0.12em',
                bottom: '0.12em',
                width: 3,
                borderRadius: 4,
                bgcolor: 'primary.main',
              },
            }}
          >
            {title}
          </Typography>

          {subtitle && (
            <Typography
              sx={{
                mt: 0.75,
                color: 'text.secondary',
                fontSize: 14,
                lineHeight: 1.6,
                maxWidth: 760,
              }}
            >
              {subtitle}
            </Typography>
          )}
        </Box>

        {actions && (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: { xs: 'flex-start', md: 'flex-end' },
              gap: 1.5,
              flexShrink: 0,
              width: { xs: '100%', md: 'auto' },
              maxWidth: '100%',
              '& > *': {
                maxWidth: '100%',
              },
            }}
          >
            {actions}
          </Box>
        )}
      </Stack>
    </Box>
  );
}
