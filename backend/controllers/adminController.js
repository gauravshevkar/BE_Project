const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Admin, College, Student,Document } = require('../models');

/**
 * Admin Login
 */
const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    // Validate input
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    // Find admin
    const admin = await Admin.findOne({ username });
    if (!admin) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, admin.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: admin._id, role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      token,
      admin: {
        id: admin._id,
        username: admin.username,
        email: admin.email
      }
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
};

/**
 * Get all colleges with pagination and filtering
 */
const getColleges = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 10 } = req.query;

    // Build filter query
    const filter = {};
    if (status) {
      filter.status = status;
    }
    if (search) {
      filter.$or = [
        { collegeName: { $regex: search, $options: 'i' } },
        { collegeCode: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const colleges = await College.find(filter)
      .select('-password')
      .sort({ registrationDate: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('approvedBy', 'username email');

    const total = await College.countDocuments(filter);

    res.json({
      success: true,
      colleges,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get colleges error:', error);
    res.status(500).json({ error: 'Server error fetching colleges' });
  }
};

/**
 * Get college by ID with student count
 */
const getCollegeById = async (req, res) => {
  try {
    const { id } = req.params;

    const college = await College.findById(id)
      .select('-password')
      .populate('approvedBy', 'username email');

    if (!college) {
      return res.status(404).json({ error: 'College not found' });
    }

    // Get student count
    const studentCount = await Student.countDocuments({ collegeId: id });

    res.json({
      success: true,
      college,
      studentCount
    });
  } catch (error) {
    console.error('Get college error:', error);
    res.status(500).json({ error: 'Server error fetching college' });
  }
};

/**
 * Approve college
 */
const approveCollege = async (req, res) => {
  try {
    const { id } = req.params;

    const college = await College.findById(id);
    if (!college) {
      return res.status(404).json({ error: 'College not found' });
    }

    if (college.status === 'approved') {
      return res.status(400).json({ error: 'College is already approved' });
    }

    college.status = 'approved';
    college.approvedDate = new Date();
    college.approvedBy = req.user.id;
    await college.save();

    res.json({
      success: true,
      message: 'College approved successfully',
      college: {
        id: college._id,
        collegeName: college.collegeName,
        status: college.status,
        approvedDate: college.approvedDate
      }
    });
  } catch (error) {
    console.error('Approve college error:', error);
    res.status(500).json({ error: 'Server error approving college' });
  }
};

/**
 * Block college
 */
const blockCollege = async (req, res) => {
  try {
    const { id } = req.params;

    const college = await College.findById(id);
    if (!college) {
      return res.status(404).json({ error: 'College not found' });
    }

    college.status = 'blocked';
    await college.save();

    res.json({
      success: true,
      message: 'College blocked successfully',
      college: {
        id: college._id,
        collegeName: college.collegeName,
        status: college.status
      }
    });
  } catch (error) {
    console.error('Block college error:', error);
    res.status(500).json({ error: 'Server error blocking college' });
  }
};

/**
 * Delete/Remove college
 */
const deleteCollege = async (req, res) => {
  try {
    const { id } = req.params;

    const college = await College.findById(id);
    if (!college) {
      return res.status(404).json({ error: 'College not found' });
    }

    // Check if college has students
    const studentCount = await Student.countDocuments({ collegeId: id });
    if (studentCount > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete college with existing students',
        studentCount
      });
    }

    await College.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'College deleted successfully'
    });
  } catch (error) {
    console.error('Delete college error:', error);
    res.status(500).json({ error: 'Server error deleting college' });
  }
};

/**
 * Get students for a specific college
 */
const getCollegeStudents = async (req, res) => {
  try {
    const { collegeId } = req.params;
    const { year, branch, search, page = 1, limit = 20 } = req.query;

    // Verify college exists
    const college = await College.findById(collegeId);
    if (!college) {
      return res.status(404).json({ error: 'College not found' });
    }

    // Build filter
    const filter = { collegeId };
    if (year) filter.academicYear = year;
    if (branch) filter.branch = branch;
    if (search) {
      filter.$or = [
        { studentName: { $regex: search, $options: 'i' } },
        { grNumber: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const students = await Student.find(filter)
      .select('-password')
      .sort({ academicYear: 1, branch: 1, rollNumber: 1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Student.countDocuments(filter);

    res.json({
      success: true,
      college: {
        id: college._id,
        name: college.collegeName,
        code: college.collegeCode
      },
      students,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get college students error:', error);
    res.status(500).json({ error: 'Server error fetching students' });
  }
};

/**
 * Get dashboard statistics
 */
const getDashboardStats = async (req, res) => {
  try {
    const totalColleges = await College.countDocuments();
    const approvedColleges = await College.countDocuments({ status: 'approved' });
    const pendingColleges = await College.countDocuments({ status: 'pending' });
    const blockedColleges = await College.countDocuments({ status: 'blocked' });
    const totalStudents = await Student.countDocuments();

    // Get recent registrations
    const recentColleges = await College.find({ status: 'pending' })
      .select('collegeName email registrationDate')
      .sort({ registrationDate: -1 })
      .limit(5);

    res.json({
      success: true,
      stats: {
        totalColleges,
        approvedColleges,
        pendingColleges,
        blockedColleges,
        totalStudents
      },
      recentColleges
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ error: 'Server error fetching statistics' });
  }
};

/**
 * Get All Students with Document Status for a College
 */
const getCollegeStudentsWithDocuments = async (req, res) => {
  try {
    const { collegeId } = req.params;
    const { page = 1, limit = 20, search = '' } = req.query;

    // Verify college exists
    const college = await College.findById(collegeId);
    if (!college) {
      return res.status(404).json({ error: 'College not found' });
    }

    // Build filter
    const filter = { collegeId };
    if (search) {
      filter.$or = [
        { studentName: { $regex: search, $options: 'i' } },
        { grNumber: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get students
    const students = await Student.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get document stats for each student
    const studentsWithDocs = await Promise.all(
      students.map(async (student) => {
        const totalDocs = await Document.countDocuments({ 
          studentId: student._id,
          status: { $ne: 'removed' }
        });
        
        const verifiedDocs = await Document.countDocuments({ 
          studentId: student._id,
          status: 'verified'
        });
        
        const pendingDocs = await Document.countDocuments({ 
          studentId: student._id,
          status: 'uploaded'
        });

        return {
          ...student.toObject(),
          documentStats: {
            total: totalDocs,
            verified: verifiedDocs,
            pending: pendingDocs
          }
        };
      })
    );

    const total = await Student.countDocuments(filter);

    res.json({
      success: true,
      college: {
        id: college._id,
        name: college.collegeName,
        code: college.collegeCode
      },
      students: studentsWithDocs,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get college students with documents error:', error);
    res.status(500).json({ error: 'Server error fetching students' });
  }
};

/**
 * Get Student Documents for Admin
 */
const getStudentDocuments = async (req, res) => {
  try {
    const { studentId } = req.params;

    // Verify student exists
    const student = await Student.findById(studentId).populate('collegeId', 'collegeName collegeCode');
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    // Get all documents for this student
    const documents = await Document.find({ 
      studentId,
      status: { $ne: 'removed' }
    })
    .populate('collegeId', 'collegeName collegeCode')
    .sort({ uploadedAt: -1 });

    res.json({
      success: true,
      student: {
        id: student._id,
        name: student.studentName,
        grNumber: student.grNumber,
        email: student.email,
        college: student.collegeId
      },
      documents
    });
  } catch (error) {
    console.error('Get student documents error:', error);
    res.status(500).json({ error: 'Server error fetching documents' });
  }
};

/**
 * View Document (Admin)
 */
const viewDocument = async (req, res) => {
  try {
    const { documentId } = req.params;

    const document = await Document.findById(documentId);
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const pathModule = require('path');
    const fsSync = require('fs');
    
    if (!fsSync.existsSync(document.filePath)) {
      return res.status(404).json({ error: 'File not found on server' });
    }

    const fileName = document.fileName || pathModule.basename(document.filePath);
    const fileExtension = pathModule.extname(fileName).toLowerCase();
    
    const contentTypes = {
      '.pdf': 'application/pdf',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    };
    
    const contentType = contentTypes[fileExtension] || 'application/octet-stream';
    
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    
    res.sendFile(pathModule.resolve(document.filePath));
  } catch (error) {
    console.error('View document error:', error);
    res.status(500).json({ error: 'Server error viewing document' });
  }
};

/**
 * Delete Document (Admin)
 */
const deleteDocument = async (req, res) => {
  try {
    const { documentId } = req.params;

    const document = await Document.findById(documentId);
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Mark as removed
    document.status = 'removed';
    await document.save();

    // Delete physical file
    const fs = require('fs').promises;
    await fs.unlink(document.filePath).catch(() => {});

    res.json({
      success: true,
      message: 'Document deleted successfully'
    });
  } catch (error) {
    console.error('Delete document error:', error);
    res.status(500).json({ error: 'Server error deleting document' });
  }
};

/**
 * Get College Statistics (Enhanced)
 */
const getCollegeStatistics = async (req, res) => {
  try {
    const { collegeId } = req.params;

    // Verify college exists
    const college = await College.findById(collegeId);
    if (!college) {
      return res.status(404).json({ error: 'College not found' });
    }

    // Total students
    const totalStudents = await Student.countDocuments({ collegeId });

    // Students with at least one document
    const studentsWithDocs = await Document.distinct('studentId', { 
      collegeId,
      status: { $ne: 'removed' }
    });

    // Total documents
    const totalDocuments = await Document.countDocuments({ 
      collegeId,
      status: { $ne: 'removed' }
    });

    // Verified documents
    const verifiedDocuments = await Document.countDocuments({ 
      collegeId,
      status: 'verified'
    });

    // Pending documents
    const pendingDocuments = await Document.countDocuments({ 
      collegeId,
      status: 'uploaded'
    });

    // Documents by type
    const documentsByType = await Document.aggregate([
      { 
        $match: { 
          collegeId: college._id,
          status: { $ne: 'removed' }
        } 
      },
      { 
        $group: { 
          _id: '$documentType', 
          count: { $sum: 1 } 
        } 
      }
    ]);

    res.json({
      success: true,
      college: {
        id: college._id,
        name: college.collegeName,
        code: college.collegeCode
      },
      statistics: {
        totalStudents,
        studentsWithDocuments: studentsWithDocs.length,
        studentsWithoutDocuments: totalStudents - studentsWithDocs.length,
        totalDocuments,
        verifiedDocuments,
        pendingDocuments,
        documentsByType: documentsByType.map(d => ({
          type: d._id,
          count: d.count
        }))
      }
    });
  } catch (error) {
    console.error('Get college statistics error:', error);
    res.status(500).json({ error: 'Server error fetching statistics' });
  }
};

module.exports = {
  login,
  getColleges,
  getCollegeById,
  approveCollege,
  blockCollege,
  deleteCollege,
  getCollegeStudents,
  getDashboardStats,
  getCollegeStudentsWithDocuments,
  getStudentDocuments,
  viewDocument,
  deleteDocument,
  getCollegeStatistics
};
