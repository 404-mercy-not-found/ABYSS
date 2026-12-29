class PIDController:

    def __init__(
        self,
        kp=1.0,
        ki=0.0,
        kd=0.0,
        output_min=-1.0,
        output_max=1.0
    ):
        self.kp = kp
        self.ki = ki
        self.kd = kd

        self.output_min = output_min
        self.output_max = output_max

        self.reset()

    def reset(self):
        self.integral = 0.0
        self.previous_error = None

        self.error = 0.0
        self.p_term = 0.0
        self.i_term = 0.0
        self.d_term = 0.0
        self.output = 0.0

    def update(self, setpoint, measurement, dt):

        if dt <= 0:
            return self.output

        self.error = setpoint - measurement

        derivative = 0.0

        if self.previous_error is not None:
            derivative = (
                self.error - self.previous_error
            ) / dt

        candidate_integral = (
            self.integral + self.error * dt
        )

        self.p_term = self.kp * self.error
        self.d_term = self.kd * derivative

        raw_output = (
            self.p_term
            + self.ki * candidate_integral
            + self.d_term
        )

        # Conditional integration prevents windup
        if (
            self.output_min <= raw_output <= self.output_max
            or (
                raw_output > self.output_max
                and self.error < 0
            )
            or (
                raw_output < self.output_min
                and self.error > 0
            )
        ):
            self.integral = candidate_integral

        self.i_term = self.ki * self.integral

        self.output = max(
            self.output_min,
            min(
                self.output_max,
                self.p_term + self.i_term + self.d_term
            )
        )

        self.previous_error = self.error

        return self.output

    def snapshot(self):
        return {
            "error": round(self.error, 5),
            "proportional": round(self.p_term, 5),
            "integral": round(self.i_term, 5),
            "derivative": round(self.d_term, 5),
            "output": round(self.output, 5)
        }
