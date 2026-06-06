import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const PickupRequest = sequelize.define(
  'PickupRequest',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userEmail: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    kg: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    wasteTypes: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'pending',
    },
    recurring: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: 'PickupRequests',
    timestamps: false,
  },
);

export default PickupRequest;

