import unittest
from engine.control.pid import PIDController


class TestPIDController(unittest.TestCase):

    def test_convergence(self):

        controller = PIDController(
            kp=0.8,
            ki=0.3,
            kd=0.1
        )

        measurement = 0.0
        dt = 0.05

        for _ in range(600):
            output = controller.update(
                10.0, measurement, dt
            )

            measurement += (
                2.0 * output - 0.1 * measurement
            ) * dt

        self.assertAlmostEqual(
            measurement, 10.0, places=3
        )

    def test_output_limits(self):

        controller = PIDController()

        self.assertEqual(
            controller.update(100, 0, 0.05), 1.0
        )

        self.assertEqual(
            controller.update(-100, 0, 0.05), -1.0
        )

    def test_reset(self):

        controller = PIDController()

        controller.update(10, 0, 0.05)
        controller.reset()

        self.assertEqual(controller.output, 0.0)
        self.assertEqual(controller.integral, 0.0)
        self.assertIsNone(controller.previous_error)


if __name__ == "__main__":
    unittest.main()
