const Incident = require('../models/Incident');

const SEVERITIES = [1, 2, 3, 4];

// GET /api/dashboard: any logged-in user
//
// - "Open" means not resolved, so it counts both open and investigating incidents.
// - Average resolution time = mean of (resolvedAt - createdAt) over incidents that are
//   resolved now. A reopened incident has resolvedAt cleared, so it is left out until
//   it is resolved again; its time is then measured from when it was first created.
async function getDashboard(req, res) {
  // $facet runs the three groupings in one pass over the collection
  const [result] = await Incident.aggregate([
    {
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        openBySeverity: [
          { $match: { status: { $ne: 'resolved' } } },
          { $group: { _id: '$severity', count: { $sum: 1 } } },
        ],
        resolution: [
          { $match: { status: 'resolved', resolvedAt: { $ne: null } } },
          {
            $group: {
              _id: null,
              averageMs: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } },
              count: { $sum: 1 },
            },
          },
        ],
      },
    },
  ]);

  // Fill in zeros, so the client always gets every status and severity
  const byStatus = { open: 0, investigating: 0, resolved: 0 };
  result.byStatus.forEach(({ _id, count }) => {
    byStatus[_id] = count;
  });

  const openBySeverity = Object.fromEntries(SEVERITIES.map((s) => [s, 0]));
  result.openBySeverity.forEach(({ _id, count }) => {
    openBySeverity[_id] = count;
  });

  const resolution = result.resolution[0];

  res.json({
    data: {
      totalOpen: byStatus.open + byStatus.investigating,
      openBySeverity,
      byStatus,
      averageResolutionMs: resolution ? Math.round(resolution.averageMs) : null,
      resolvedCount: resolution ? resolution.count : 0,
    },
  });
}

module.exports = { getDashboard };
